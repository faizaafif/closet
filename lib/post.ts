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
};

type PostRow = {
  id: string;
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

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function isValidId(id: string) {
  return UUID_PATTERN.test(id);
}

/** Returns null if the post doesn't exist (or the id is malformed). */
export async function getPostDetail(
  postId: string,
  currentUserId: string
): Promise<PostDetail | null> {
  // A malformed id would make Postgres throw; treat it as "not found".
  if (!isValidId(postId)) return null;

  const supabase = await createSupabaseServerClient();

  // Fetch the post and its comments at the same time.
  const [postResult, commentsResult] = await Promise.all([
    supabase
      .from("posts")
      .select(
        "id, caption, occasion, tags, image_paths, created_at, author:profiles(username, display_name)"
      )
      .eq("id", postId)
      .maybeSingle()
      .overrideTypes<PostRow, { merge: false }>(),
    supabase
      .from("comments")
      .select("id, body, parent_id, author_id, created_at, author:profiles(username, display_name)")
      .eq("post_id", postId)
      .order("created_at", { ascending: true })
      .overrideTypes<CommentRow[], { merge: false }>(),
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

  return {
    id: post.id,
    caption: post.caption,
    occasionLabel:
      OCCASIONS.find((item) => item.value === post.occasion)?.label ?? post.occasion,
    tags: post.tags,
    imageUrls: post.image_paths.map(
      (path) => supabase.storage.from(POST_IMAGE_BUCKET).getPublicUrl(path).data.publicUrl
    ),
    author: toAuthor(post.author),
    postedAgo: formatTimeAgo(new Date(post.created_at).getTime(), now),
    commentCount: rows.length,
    threads,
  };
}
