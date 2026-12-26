import { createSupabaseServerClient } from "@/lib/supabase/server";
import { OCCASIONS, POST_IMAGE_BUCKET } from "@/lib/posts";

// Server-side only: reads the feed with the signed-in user's session,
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
};

export type FeedPage = {
  posts: FeedPost[];
  // created_at of the last post shown; pass it back to get older posts.
  // null when there's nothing more to load.
  nextCursor: string | null;
  error: boolean;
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

export async function getFeedPage(cursor?: string): Promise<FeedPage> {
  const supabase = await createSupabaseServerClient();

  let query = supabase
    .from("posts")
    // `author:profiles(...)` follows the author_id foreign key, so each
    // post comes back with its author's profile in the same request.
    .select(
      "id, caption, occasion, tags, image_paths, created_at, author:profiles(username, display_name)"
    )
    .order("created_at", { ascending: false })
    // Ask for one extra row: if it comes back, there's another page.
    .limit(FEED_PAGE_SIZE + 1);

  if (cursor) {
    query = query.lt("created_at", cursor);
  }

  const { data, error } = await query.overrideTypes<PostRow[], { merge: false }>();

  if (error || !data) {
    return { posts: [], nextCursor: null, error: true };
  }

  const hasMore = data.length > FEED_PAGE_SIZE;
  const rows = data.slice(0, FEED_PAGE_SIZE);
  const now = Date.now();

  const posts: FeedPost[] = rows.map((row) => ({
    id: row.id,
    caption: row.caption,
    occasionLabel:
      OCCASIONS.find((item) => item.value === row.occasion)?.label ?? row.occasion,
    tags: row.tags,
    imageUrls: row.image_paths.map(
      (path) => supabase.storage.from(POST_IMAGE_BUCKET).getPublicUrl(path).data.publicUrl
    ),
    author: {
      username: row.author?.username ?? "unknown",
      displayName: row.author?.display_name ?? "Someone",
    },
    postedAgo: formatTimeAgo(new Date(row.created_at).getTime(), now),
  }));

  return {
    posts,
    nextCursor: hasMore ? rows[rows.length - 1].created_at : null,
    error: false,
  };
}

function formatTimeAgo(then: number, now: number) {
  const seconds = Math.max(0, Math.floor((now - then) / 1000));
  if (seconds < 60) return "just now";
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days}d`;
  const weeks = Math.floor(days / 7);
  if (days < 30) return `${weeks}w`;
  const months = Math.floor(days / 30);
  if (months < 12) return `${months}mo`;
  return `${Math.floor(days / 365)}y`;
}
