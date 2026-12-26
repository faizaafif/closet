import Link from "next/link";
import { NewPostForm } from "./new-post-form";

export const metadata = {
  title: "New post · closet",
};

// Signed-out visitors never reach this page: proxy.ts redirects
// everything under /community to /login.
export default function NewPostPage() {
  return (
    <div className="min-h-screen bg-cream text-charcoal">
      <header className="border-b border-charcoal/10">
        <div className="mx-auto flex w-full max-w-5xl items-center justify-between px-6 py-5">
          <Link
            href="/community"
            className="text-xl font-semibold tracking-tight focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-charcoal"
          >
            closet
          </Link>
          <Link
            href="/community"
            className="rounded-full border border-charcoal/30 px-4 py-2 text-sm font-semibold transition hover:bg-charcoal/5 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-charcoal"
          >
            Cancel
          </Link>
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-5xl flex-col gap-8 px-6 py-12 md:py-16">
        <div className="flex flex-col gap-3">
          <span className="text-xs font-semibold uppercase tracking-[0.3em] text-charcoal/60">
            New post
          </span>
          <h1 className="font-display text-4xl leading-tight md:text-5xl">
            Ask the community.
          </h1>
          <p className="max-w-xl text-sm leading-7 text-charcoal/70 md:text-base">
            Share a piece or an outfit and ask how people would style it.
            Your clothes are the focus. Faces are optional.
          </p>
        </div>

        <NewPostForm />
      </main>
    </div>
  );
}
