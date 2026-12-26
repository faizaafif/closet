import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { getFeedPage } from "@/lib/feed";
import { CommunityHeader } from "./community-header";
import { Feed } from "./feed";
import { FeedSkeleton } from "./feed-skeleton";

export default function CommunityPage() {
  return (
    <div className="min-h-screen bg-cream text-charcoal">
      <CommunityHeader current="feed" />

      <main className="mx-auto flex w-full max-w-6xl flex-col gap-10 px-6 py-12 md:py-16">
        <div className="flex flex-col gap-3">
          <span className="text-xs font-semibold uppercase tracking-[0.3em] text-charcoal/60">
            Community
          </span>
          <h1 className="font-display text-4xl leading-tight md:text-5xl">
            What everyone&apos;s styling.
          </h1>
        </div>
        <Suspense fallback={<FeedSkeleton />}>
          <FeedSection />
        </Suspense>
      </main>
    </div>
  );
}

// Reads the session cookie, so it must render behind a Suspense boundary
// (required by cacheComponents). proxy.ts already redirects signed-out
// visitors; the redirect here is a second line of defense.
async function FeedSection() {
  // The session check reads the current time (to see if the login has
  // expired), which Next won't allow while pre-rendering. connection()
  // makes everything below run only for a real request.
  await connection();
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const { posts, nextCursor, error } = await getFeedPage();

  if (error) {
    return (
      <p className="rounded-2xl bg-peach/20 px-5 py-4 text-sm" role="alert">
        Couldn&apos;t load the feed. Refresh the page to try again.
      </p>
    );
  }

  if (posts.length === 0) {
    return (
      <div className="flex flex-col items-start gap-4 rounded-3xl bg-sage/50 px-6 py-12 md:px-12">
        <h2 className="font-display text-2xl md:text-3xl">No posts yet.</h2>
        <p className="max-w-md text-sm leading-7 text-charcoal/70">
          Be the first to share a piece and ask how the community would style
          it.
        </p>
        <Link
          href="/community/new"
          className="rounded-full bg-charcoal px-6 py-3 text-sm font-semibold text-cream transition hover:bg-charcoal/90 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-charcoal"
        >
          Create a post
        </Link>
      </div>
    );
  }

  return <Feed initialPosts={posts} initialCursor={nextCursor} />;
}
