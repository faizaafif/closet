import { createSupabaseServerClient } from "@/lib/supabase/server";
import { OCCASIONS, POST_IMAGE_BUCKET } from "@/lib/posts";
import { formatTimeAgo } from "@/lib/time";

// Server-side only: loads one post and its comments with the signed-in
// user's session, so RLS applies.

export type PostComment = {
  id: string;
  body: string;
  author: { username: string; displayName: string };
  postedAgo: string;
  isOwn: boolean; // shows the Delete button
};

// A top-level comment with its replies (only one level deep).
export type CommentThread = PostComment & { replies: PostComment[] };

export type Poll = {
  options: { id: string; label: string; votes: number }[];
  totalVotes: number;
  myVoteOptionId: string | null; // null if you haven't voted
  // Results are shown once you've voted, and always to the post's author.
  showResults: boolean;
};

export type PostDetail = {
  id: string;
  caption: string;
  occasionLabel: string;
  tags: string[];
  imageUrls: string[];
  author: { username: string; displayName: string };
  postedAgo: string;
  commentCount: number;
  threads: CommentThread[];
  poll: Poll | null; // null when the post has no poll
  isSaved: boolean;
};

type PostRow = {
  id: string;
  author_id: string;
  caption: string;
  occasion: string;
  tags: string[];
  image_paths: string[];
  created_at: string;
  author: { username: string; display_name: string } | null;
};

type CommentRow = {
  id: string;
  body: string;
  parent_id: string | null;
  author_id: string;
  created_at: string;
  author: { username: string; display_name: string } | null;
};

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function isValidId(id: string) {
  return UUID_PATTERN.test(id);
}

/** Returns null if the post doesn't exist (or the id is malformed). */
export async function getPostDetail(
  postId: string,
  currentUserId: string,
): Promise<PostDetail | null> {
  // A malformed id would make Postgres throw; treat it as "not found".
  if (!isValidId(postId)) return null;

  const supabase = await createSupabaseServerClient();

  // Fetch the post, comments and poll data all at the same time.
  const [
    postResult,
    commentsResult,
    optionsResult,
    myVoteResult,
    resultsResult,
    savedResult,
  ] = await Promise.all([
    supabase
      .from("posts")
      .select(
        "id, author_id, caption, occasion, tags, image_paths, created_at, author:profiles!posts_author_id_fkey(username, display_name)",
      )
      .eq("id", postId)
      .maybeSingle()
      .overrideTypes<PostRow, { merge: false }>(),
    supabase
      .from("comments")
      .select(
        "id, body, parent_id, author_id, created_at, author:profiles(username, display_name)",
      )
      .eq("post_id", postId)
      .order("created_at", { ascending: true })
      .overrideTypes<CommentRow[], { merge: false }>(),
    supabase
      .from("poll_options")
      .select("id, label")
      .eq("post_id", postId)
      .order("position", { ascending: true }),
    // RLS only ever returns your own vote.
    supabase
      .from("poll_votes")
      .select("option_id")
      .eq("post_id", postId)
      .maybeSingle(),
    // Totals per option (never who voted).
    supabase.rpc("poll_results", { target_post_id: postId }),
    // RLS only ever returns your own save.
    supabase
      .from("saved_posts")
      .select("post_id")
      .eq("post_id", postId)
      .maybeSingle(),
  ]);

  const post = postResult.data;
  if (!post) return null;

  const now = Date.now();
  const toAuthor = (author: CommentRow["author"]) => ({
    username: author?.username ?? "unknown",
    displayName: author?.display_name ?? "Someone",
  });

  // Turn the flat list into threads: top-level comments, each with replies.
  const rows = commentsResult.data ?? [];
  const threads: CommentThread[] = [];
  const threadById = new Map<string, CommentThread>();

  for (const row of rows) {
    const comment: PostComment = {
      id: row.id,
      body: row.body,
      author: toAuthor(row.author),
      postedAgo: formatTimeAgo(new Date(row.created_at).getTime(), now),
      isOwn: row.author_id === currentUserId,
    };
    if (row.parent_id === null) {
      const thread = { ...comment, replies: [] };
      threads.push(thread);
      threadById.set(row.id, thread);
    } else {
      // Oldest-first order means the parent has always been seen already.
      threadById.get(row.parent_id)?.replies.push(comment);
    }
  }

  let poll: Poll | null = null;
  const optionRows = (optionsResult.data ?? []) as {
    id: string;
    label: string;
  }[];
  if (optionRows.length > 0) {
    const votesByOption = new Map<string, number>(
      (
        (resultsResult.data ?? []) as { option_id: string; votes: number }[]
      ).map((row) => [row.option_id, Number(row.votes)]),
    );
    const options = optionRows.map((option) => ({
      id: option.id,
      label: option.label,
      votes: votesByOption.get(option.id) ?? 0,
    }));
    const myVoteOptionId =
      (myVoteResult.data as { option_id: string } | null)?.option_id ?? null;
    poll = {
      options,
      totalVotes: options.reduce((sum, option) => sum + option.votes, 0),
      myVoteOptionId,
      showResults: myVoteOptionId !== null || post.author_id === currentUserId,
    };
  }

  return {
    id: post.id,
    caption: post.caption,
    occasionLabel:
      OCCASIONS.find((item) => item.value === post.occasion)?.label ??
      post.occasion,
    tags: post.tags,
    imageUrls: post.image_paths.map(
      (path) =>
        supabase.storage.from(POST_IMAGE_BUCKET).getPublicUrl(path).data
          .publicUrl,
    ),
    author: toAuthor(post.author),
    postedAgo: formatTimeAgo(new Date(post.created_at).getTime(), now),
    commentCount: rows.length,
    threads,
    poll,
    isSaved: savedResult.data !== null,
  };
}
