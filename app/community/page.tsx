import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { getFeedPage } from "@/lib/feed";
import { Feed } from "./feed";

async function handleLogout() {
  "use server";
  const serverClient = await createSupabaseServerClient();
  await serverClient.auth.signOut();
  redirect("/login");
}

export default function CommunityPage() {
  return (
    <div className="min-h-screen bg-cream text-charcoal">
      <header className="border-b border-charcoal/10">
        <div className="mx-auto flex w-full max-w-6xl items-center justify-between px-6 py-5">
          <Link
            href="/"
            className="text-xl font-semibold tracking-tight focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-charcoal"
          >
            closet
          </Link>
          <div className="flex items-center gap-3">
            <Link
              href="/community/new"
              className="rounded-full bg-charcoal px-4 py-2 text-sm font-semibold text-cream transition hover:bg-charcoal/90 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-charcoal"
            >
              New post
            </Link>
            <form action={handleLogout}>
              <button
                type="submit"
                className="rounded-full border border-charcoal/30 px-4 py-2 text-sm font-semibold transition hover:bg-charcoal/5 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-charcoal"
              >
                Log out
              </button>
            </form>
          </div>
        </div>
      </header>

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
          Be the first to share a piece and ask how the community would style it.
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

// Grey placeholder cards shown while the feed loads.
function FeedSkeleton() {
  return (
    <div
      className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3"
      aria-busy="true"
      aria-label="Loading posts"
    >
      {[0, 1, 2].map((key) => (
        <div
          key={key}
          className="flex animate-pulse flex-col overflow-hidden rounded-3xl border border-charcoal/10 bg-white/70"
        >
          <div className="aspect-[4/5] bg-charcoal/10" />
          <div className="flex flex-col gap-3 p-5">
            <div className="h-3 w-1/2 rounded-full bg-charcoal/10" />
            <div className="h-3 w-full rounded-full bg-charcoal/10" />
            <div className="h-3 w-3/4 rounded-full bg-charcoal/10" />
          </div>
        </div>
      ))}
    </div>
  );
}
