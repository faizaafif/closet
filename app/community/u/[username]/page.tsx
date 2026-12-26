import { Suspense } from "react";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { connection } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { getFeedPage } from "@/lib/feed";
import { getProfileByUsername } from "@/lib/profile";
import { CommunityHeader } from "../../community-header";
import { Feed } from "../../feed";
import { FeedSkeleton } from "../../feed-skeleton";
import { LogoutButton } from "../../logout-button";

export const metadata = {
  title: "Profile · closet",
};

const focusRing =
  "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-charcoal";

export default function ProfilePage({
  params,
}: PageProps<"/community/u/[username]">) {
  return (
    <div className="min-h-screen bg-cream text-charcoal">
      <CommunityHeader current="profile" />
      <main className="mx-auto flex w-full max-w-6xl flex-col gap-10 px-6 py-12 md:py-16">
        {/* The username is only known per request, so it's read inside Suspense. */}
        <Suspense fallback={<ProfileSkeleton />}>
          {params.then(({ username }) => (
            <ProfileSection username={username} />
          ))}
        </Suspense>
      </main>
    </div>
  );
}

async function ProfileSection({ username }: { username: string }) {
  await connection();
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    redirect("/login");
  }

  const profile = await getProfileByUsername(username);
  if (!profile) {
    notFound();
  }

  const isMe = profile.id === user.id;
  const { posts, nextCursor, error } = await getFeedPage(undefined, profile.id);

  return (
    <>
      <section className="flex flex-col gap-6 rounded-3xl bg-sage/50 px-6 py-10 md:flex-row md:items-end md:justify-between md:px-12">
        <div className="flex flex-col gap-3">
          <span className="text-xs font-semibold uppercase tracking-[0.3em] text-charcoal/60">
            {isMe ? "Your profile" : "Profile"}
          </span>
          <h1 className="font-display text-4xl leading-tight md:text-5xl">
            {profile.displayName}
          </h1>
          <p className="text-sm text-charcoal/60">@{profile.username}</p>
          {profile.bio ? (
            <p className="max-w-xl whitespace-pre-line text-sm leading-7 text-charcoal/80 md:text-base">
              {profile.bio}
            </p>
          ) : isMe ? (
            <p className="text-sm text-charcoal/50">
              Add a short bio so people know your style.
            </p>
          ) : null}
          <p className="flex flex-wrap gap-x-4 text-sm text-charcoal/60">
            <span>
              <span className="font-semibold text-charcoal">
                {profile.postCount}
              </span>{" "}
              {profile.postCount === 1 ? "post" : "posts"}
            </span>
            <span>Joined {profile.joined}</span>
          </p>
        </div>

        {isMe ? (
          <div className="flex flex-wrap gap-3">
            <Link
              href="/community/profile/edit"
              className={`rounded-full bg-charcoal px-5 py-2 text-sm font-semibold text-cream transition hover:bg-charcoal/90 ${focusRing}`}
            >
              Edit profile
            </Link>
            <LogoutButton />
          </div>
        ) : null}
      </section>

      {error ? (
        <p className="rounded-2xl bg-peach/20 px-5 py-4 text-sm" role="alert">
          Couldn&apos;t load posts. Refresh the page to try again.
        </p>
      ) : posts.length === 0 ? (
        <div className="flex flex-col items-start gap-4 rounded-3xl border border-charcoal/10 px-6 py-12 md:px-12">
          <h2 className="font-display text-2xl">No posts yet.</h2>
          {isMe ? (
            <Link
              href="/community/new"
              className={`rounded-full bg-charcoal px-6 py-3 text-sm font-semibold text-cream transition hover:bg-charcoal/90 ${focusRing}`}
            >
              Share your first look
            </Link>
          ) : (
            <p className="text-sm text-charcoal/60">
              @{profile.username} hasn&apos;t shared anything yet.
            </p>
          )}
        </div>
      ) : (
        <Feed
          initialPosts={posts}
          initialCursor={nextCursor}
          source={`author:${profile.id}`}
        />
      )}
    </>
  );
}

function ProfileSkeleton() {
  return (
    <div
      className="flex flex-col gap-10"
      aria-busy="true"
      aria-label="Loading profile"
    >
      <div className="flex animate-pulse flex-col gap-4 rounded-3xl bg-sage/30 px-6 py-10 md:px-12">
        <div className="h-3 w-24 rounded-full bg-charcoal/10" />
        <div className="h-10 w-64 rounded-full bg-charcoal/10" />
        <div className="h-3 w-32 rounded-full bg-charcoal/10" />
      </div>
      <FeedSkeleton />
    </div>
  );
}
