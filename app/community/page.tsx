import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";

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
        <div className="mx-auto flex w-full max-w-5xl items-center justify-between px-6 py-5">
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

      <main className="mx-auto flex w-full max-w-5xl flex-col gap-6 px-6 py-16">
        <span className="text-xs font-semibold uppercase tracking-[0.3em] text-charcoal/60">
          Community preview
        </span>
        <h1 className="font-display text-4xl leading-tight md:text-5xl">
          You are signed in.
        </h1>
        <Suspense
          fallback={
            <p className="text-sm leading-7 text-charcoal/40 md:text-base">
              Loading your profile…
            </p>
          }
        >
          <Welcome />
        </Suspense>
      </main>
    </div>
  );
}

// Reads the session cookie, so it must render behind a Suspense boundary
// (required by cacheComponents). proxy.ts already redirects signed-out
// visitors; the redirect here is a second line of defense.
async function Welcome() {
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

  // RLS lets signed-in users read profiles, so this is a normal query.
  const { data: profile } = await supabase
    .from("profiles")
    .select("username, display_name")
    .eq("id", user.id)
    .maybeSingle();

  if (!profile) {
    // Only happens if the profiles migration hasn't been run yet.
    return (
      <p className="text-sm leading-7 text-charcoal/70 md:text-base">
        Welcome, {user.email}. Your profile isn&apos;t set up yet.
      </p>
    );
  }

  return (
    <p className="text-sm leading-7 text-charcoal/70 md:text-base">
      Welcome, <span className="font-semibold text-charcoal">{profile.display_name}</span>{" "}
      <span className="text-charcoal/50">@{profile.username}</span>. The community
      feed will live here next.
    </p>
  );
}
