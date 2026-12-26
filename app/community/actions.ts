"use server";

import { createSupabaseServerClient } from "@/lib/supabase/server";
import { getFeedPage, getSavedPage, type FeedPage } from "@/lib/feed";
import { isValidId } from "@/lib/post";

// Which list "Load more" continues: the feed, your saved posts, or one
// person's posts ("author:<their user id>").
export type FeedSource = "feed" | "saved" | `author:${string}`;

// Called by the "Load more" button, on both the feed and the Saved page.
// Runs on the server with the user's session, so RLS still applies.
export async function loadMorePosts(
  cursor: string,
  source: FeedSource,
): Promise<FeedPage> {
  // The cursor comes from the browser, so don't trust it blindly.
  if (Number.isNaN(Date.parse(cursor))) {
    return { posts: [], nextCursor: null, error: true };
  }
  if (source === "saved") return getSavedPage(cursor);
  if (source.startsWith("author:")) {
    const authorId = source.slice("author:".length);
    if (!isValidId(authorId)) {
      return { posts: [], nextCursor: null, error: true };
    }
    return getFeedPage(cursor, authorId);
  }
  return getFeedPage(cursor);
}

export type SaveResult = { error?: string };

export async function savePost(postId: string): Promise<SaveResult> {
  if (!isValidId(postId)) return { error: "Something went wrong." };

  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Please log in again." };

  // upsert + ignoreDuplicates: saving an already-saved post is a no-op,
  // not an error (e.g. if you double-click or have two tabs open).
  const { error } = await supabase
    .from("saved_posts")
    .upsert(
      { post_id: postId, user_id: user.id },
      { onConflict: "user_id,post_id", ignoreDuplicates: true },
    );

  return error ? { error: "Couldn't save. Try again." } : {};
}

export async function unsavePost(postId: string): Promise<SaveResult> {
  if (!isValidId(postId)) return { error: "Something went wrong." };

  const supabase = await createSupabaseServerClient();
  // RLS only lets this remove your own save.
  const { error } = await supabase
    .from("saved_posts")
    .delete()
    .eq("post_id", postId);

  return error ? { error: "Couldn't unsave. Try again." } : {};
}
