import Link from "next/link";

// Shown when no one has that username.
export default function ProfileNotFound() {
  return (
    <div className="flex flex-col items-start gap-4 rounded-3xl bg-sage/50 px-6 py-12 md:px-12">
      <h1 className="font-display text-3xl">No one by that name.</h1>
      <p className="max-w-md text-sm leading-7 text-charcoal/70">
        Check the username, or head back to the feed.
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
