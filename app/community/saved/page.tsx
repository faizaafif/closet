import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { getSavedPage } from "@/lib/feed";
import { CommunityHeader } from "../community-header";
import { Feed } from "../feed";
import { FeedSkeleton } from "../feed-skeleton";

export const metadata = {
  title: "Saved · closet",
};

export default function SavedPage() {
  return (
    <div className="min-h-screen bg-cream text-charcoal">
      <CommunityHeader current="saved" />

      <main className="mx-auto flex w-full max-w-6xl flex-col gap-10 px-6 py-12 md:py-16">
        <div className="flex flex-col gap-3">
          <span className="text-xs font-semibold uppercase tracking-[0.3em] text-charcoal/60">
            Saved
          </span>
          <h1 className="font-display text-4xl leading-tight md:text-5xl">
            Looks you want to remember.
          </h1>
          <p className="text-sm text-charcoal/60">
            Only you can see what you&apos;ve saved.
          </p>
        </div>
        <Suspense fallback={<FeedSkeleton />}>
          <SavedSection />
        </Suspense>
      </main>
    </div>
  );
}

async function SavedSection() {
  await connection();
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const { posts, nextCursor, error } = await getSavedPage();

  if (error) {
    return (
      <p className="rounded-2xl bg-peach/20 px-5 py-4 text-sm" role="alert">
        Couldn&apos;t load your saved posts. Refresh the page to try again.
      </p>
    );
  }

  if (posts.length === 0) {
    return (
      <div className="flex flex-col items-start gap-4 rounded-3xl bg-lilac/40 px-6 py-12 md:px-12">
        <h2 className="font-display text-2xl md:text-3xl">
          Nothing saved yet.
        </h2>
        <p className="max-w-md text-sm leading-7 text-charcoal/70">
          Tap the bookmark on any post to keep it here for later.
        </p>
        <Link
          href="/community"
          className="rounded-full bg-charcoal px-6 py-3 text-sm font-semibold text-cream transition hover:bg-charcoal/90 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-charcoal"
        >
          Browse the feed
        </Link>
      </div>
    );
  }

  return (
    <Feed initialPosts={posts} initialCursor={nextCursor} source="saved" />
  );
}
