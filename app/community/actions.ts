"use server";

import { getFeedPage, type FeedPage } from "@/lib/feed";

// Called by the "Load more" button. Runs on the server with the
// user's session, so RLS still applies.
export async function loadMorePosts(cursor: string): Promise<FeedPage> {
  // The cursor comes from the browser, so don't trust it blindly.
  if (Number.isNaN(Date.parse(cursor))) {
    return { posts: [], nextCursor: null, error: true };
  }
  return getFeedPage(cursor);
}
