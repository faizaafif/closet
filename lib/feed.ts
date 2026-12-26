import { createSupabaseServerClient } from "@/lib/supabase/server";
import { OCCASIONS, POST_IMAGE_BUCKET } from "@/lib/posts";
import { formatTimeAgo } from "@/lib/time";

// Server-side only: reads posts with the signed-in user's session,
// so RLS decides what they're allowed to see.

export const FEED_PAGE_SIZE = 12;

// Everything a post card needs, already formatted on the server.
export type FeedPost = {
  id: string;
  caption: string;
  occasionLabel: string;
  tags: string[];
  imageUrls: string[];
  author: { username: string; displayName: string };
  postedAgo: string; // "3h", "2d"…
  commentCount: number;
  hasPoll: boolean;
  isSaved: boolean;
};

export type FeedPage = {
  posts: FeedPost[];
  // Timestamp of the last item shown; pass it back to get the next page.
  // null when there's nothing more to load.
  nextCursor: string | null;
  error: boolean;
};

// The columns every post card needs. Used by both the feed and Saved.
// - `author:profiles!posts_author_id_fkey(...)` follows the author_id
//   foreign key. The name is needed because posts and profiles are also
//   linked through poll_votes and saved_posts.
// - `comments(count)` / `poll_options(count)` are counted by the database.
// - `my_save:saved_posts(post_id)` only ever contains YOUR save (RLS),
//   so a non-empty list means you've saved this post.
const POST_CARD_COLUMNS =
  "id, caption, occasion, tags, image_paths, created_at, author:profiles!posts_author_id_fkey(username, display_name), comments(count), poll_options(count), my_save:saved_posts(post_id)";

type PostRow = {
  id: string;
  caption: string;
  occasion: string;
  tags: string[];
  image_paths: string[];
  created_at: string;
  author: { username: string; display_name: string } | null;
  comments: { count: number }[];
  poll_options: { count: number }[];
  my_save: { post_id: string }[];
};

type Supabase = Awaited<ReturnType<typeof createSupabaseServerClient>>;

function toFeedPost(row: PostRow, supabase: Supabase, now: number): FeedPost {
  return {
    id: row.id,
    caption: row.caption,
    occasionLabel:
      OCCASIONS.find((item) => item.value === row.occasion)?.label ??
      row.occasion,
    tags: row.tags,
    imageUrls: row.image_paths.map(
      (path) =>
        supabase.storage.from(POST_IMAGE_BUCKET).getPublicUrl(path).data
          .publicUrl,
    ),
    author: {
      username: row.author?.username ?? "unknown",
      displayName: row.author?.display_name ?? "Someone",
    },
    postedAgo: formatTimeAgo(new Date(row.created_at).getTime(), now),
    commentCount: row.comments[0]?.count ?? 0,
    hasPoll: (row.poll_options[0]?.count ?? 0) > 0,
    isSaved: row.my_save.length > 0,
  };
}

/**
 * Posts, newest first: everyone's (the community feed), or only one
 * person's when authorId is given (their profile page).
 */
export async function getFeedPage(
  cursor?: string,
  authorId?: string,
): Promise<FeedPage> {
  const supabase = await createSupabaseServerClient();

  let query = supabase
    .from("posts")
    .select(POST_CARD_COLUMNS)
    .order("created_at", { ascending: false })
    // Ask for one extra row: if it comes back, there's another page.
    .limit(FEED_PAGE_SIZE + 1);

  if (cursor) {
    query = query.lt("created_at", cursor);
  }
  if (authorId) {
    query = query.eq("author_id", authorId);
  }

  const { data, error } = await query.overrideTypes<
    PostRow[],
    { merge: false }
  >();
  if (error || !data) {
    return { posts: [], nextCursor: null, error: true };
  }

  const hasMore = data.length > FEED_PAGE_SIZE;
  const rows = data.slice(0, FEED_PAGE_SIZE);
  const now = Date.now();

  return {
    posts: rows.map((row) => toFeedPost(row, supabase, now)),
    nextCursor: hasMore ? rows[rows.length - 1].created_at : null,
    error: false,
  };
}

type SavedRow = { created_at: string; post: PostRow | null };

/** Your saved posts, most recently saved first. */
export async function getSavedPage(cursor?: string): Promise<FeedPage> {
  const supabase = await createSupabaseServerClient();

  // RLS only returns your own saves, so no user filter is needed.
  let query = supabase
    .from("saved_posts")
    .select(`created_at, post:posts(${POST_CARD_COLUMNS})`)
    .order("created_at", { ascending: false })
    .limit(FEED_PAGE_SIZE + 1);

  if (cursor) {
    // The cursor here is when you saved, not when the post was made.
    query = query.lt("created_at", cursor);
  }

  const { data, error } = await query.overrideTypes<
    SavedRow[],
    { merge: false }
  >();
  if (error || !data) {
    return { posts: [], nextCursor: null, error: true };
  }

  const hasMore = data.length > FEED_PAGE_SIZE;
  const rows = data.slice(0, FEED_PAGE_SIZE);
  const now = Date.now();

  return {
    posts: rows
      .filter((row): row is SavedRow & { post: PostRow } => row.post !== null)
      .map((row) => toFeedPost(row.post, supabase, now)),
    nextCursor: hasMore ? rows[rows.length - 1].created_at : null,
    error: false,
  };
}
