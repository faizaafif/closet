import Link from "next/link";
import { redirect } from "next/navigation";
import { createSupabaseServerClient } from "@/lib/supabase/server";

async function handleLogout() {
  "use server";
  const serverClient = await createSupabaseServerClient();
  await serverClient.auth.signOut();
  redirect("/login");
}

const focusRing =
  "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-charcoal";

// Header for signed-in pages (feed, saved).
export function CommunityHeader({ current }: { current?: "feed" | "saved" }) {
  return (
    <header className="border-b border-charcoal/10">
      <div className="mx-auto flex w-full max-w-6xl items-center justify-between gap-4 px-6 py-5">
        <Link
          href="/community"
          className={`text-xl font-semibold tracking-tight ${focusRing}`}
        >
          closet
        </Link>
        <nav aria-label="Main" className="flex items-center gap-2 sm:gap-3">
          <Link
            href="/community/saved"
            aria-current={current === "saved" ? "page" : undefined}
            className={`rounded-full px-3 py-2 text-sm font-semibold transition hover:bg-charcoal/5 aria-[current=page]:bg-charcoal/10 ${focusRing}`}
          >
            Saved
          </Link>
          <Link
            href="/community/new"
            className={`rounded-full bg-charcoal px-4 py-2 text-sm font-semibold text-cream transition hover:bg-charcoal/90 ${focusRing}`}
          >
            New post
          </Link>
          <form action={handleLogout}>
            <button
              type="submit"
              className={`rounded-full border border-charcoal/30 px-4 py-2 text-sm font-semibold transition hover:bg-charcoal/5 ${focusRing}`}
            >
              Log out
            </button>
          </form>
        </nav>
      </div>
    </header>
  );
}
