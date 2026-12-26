import Link from "next/link";

// Shown when a post id doesn't exist (deleted, mistyped link, etc.).
export default function PostNotFound() {
  return (
    <div className="flex flex-col items-start gap-4 rounded-3xl bg-sage/50 px-6 py-12 md:px-12">
      <h1 className="font-display text-3xl">This post isn&apos;t here.</h1>
      <p className="max-w-md text-sm leading-7 text-charcoal/70">
        It may have been deleted, or the link is wrong.
      </p>
      <Link
        href="/community"
        className="rounded-full bg-charcoal px-6 py-3 text-sm font-semibold text-cream transition hover:bg-charcoal/90 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-charcoal"
      >
        Back to the feed
      </Link>
    </div>
  );
}
