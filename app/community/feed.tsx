"use client";

import { useState, useTransition } from "react";
import type { FeedPost } from "@/lib/feed";
import { loadMorePosts, type FeedSource } from "./actions";
import { PostCard } from "./post-card";

type FeedProps = {
  initialPosts: FeedPost[];
  initialCursor: string | null;
  source?: FeedSource; // which list "Load more" continues
};

// The first page is rendered on the server; this component keeps the
// list in state so "Load more" can append older posts underneath.
export function Feed({
  initialPosts,
  initialCursor,
  source = "feed",
}: FeedProps) {
  const [posts, setPosts] = useState(initialPosts);
  const [cursor, setCursor] = useState(initialCursor);
  const [loadError, setLoadError] = useState(false);
  const [isLoading, startTransition] = useTransition();

  const handleLoadMore = () => {
    if (!cursor) return;
    setLoadError(false);
    startTransition(async () => {
      const page = await loadMorePosts(cursor, source);
      if (page.error) {
        setLoadError(true);
        return;
      }
      // Skip any post already on screen (e.g. if new ones were added meanwhile).
      setPosts((current) => {
        const seen = new Set(current.map((post) => post.id));
        return [...current, ...page.posts.filter((post) => !seen.has(post.id))];
      });
      setCursor(page.nextCursor);
    });
  };

  return (
    <div className="flex flex-col gap-10">
      {/* 1 column on phones, 2 on tablets, 3 on desktop */}
      <ul className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {posts.map((post, index) => (
          <li key={post.id} className="flex">
            <PostCard post={post} eager={index < 3} />
          </li>
        ))}
      </ul>

      {cursor ? (
        <div className="flex flex-col items-center gap-3">
          <button
            type="button"
            onClick={handleLoadMore}
            disabled={isLoading}
            className="rounded-full border border-charcoal/30 px-6 py-3 text-sm font-semibold transition hover:bg-charcoal/5 disabled:cursor-not-allowed disabled:opacity-60 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-charcoal"
          >
            {isLoading ? "Loading…" : "Load more"}
          </button>
          {loadError ? (
            <p className="text-sm text-charcoal/70" role="alert">
              Couldn&apos;t load more posts. Try again.
            </p>
          ) : null}
        </div>
      ) : posts.length > 0 ? (
        <p className="text-center text-sm text-charcoal/50">
          You&apos;re all caught up.
        </p>
      ) : null}
    </div>
  );
}
