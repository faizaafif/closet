import Link from "next/link";

export const metadata = {
  title: "Link expired · closet",
};

export default function AuthErrorPage() {
  return (
    <div className="flex min-h-screen flex-col bg-cream text-charcoal">
      <header className="border-b border-charcoal/10">
        <div className="mx-auto flex w-full max-w-5xl items-center px-6 py-5">
          <Link
            href="/"
            className="text-xl font-semibold tracking-tight focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-charcoal"
          >
            closet
          </Link>
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-xl flex-1 flex-col justify-center gap-6 px-6 py-16">
        <span className="text-xs font-semibold uppercase tracking-[0.3em] text-charcoal/60">
          Confirmation link
        </span>
        <h1 className="font-display text-4xl leading-tight md:text-5xl">
          That link didn&apos;t work.
        </h1>
        <p className="text-sm leading-7 text-charcoal/70 md:text-base">
          It may have expired, already been used, or been opened in a different
          browser from the one you signed up in. If you already confirmed your
          email, just log in. Otherwise, sign up again to get a fresh link.
        </p>
        <div className="flex flex-wrap gap-3">
          <Link
            href="/login"
            className="rounded-full bg-charcoal px-6 py-3 text-sm font-semibold text-cream transition hover:bg-charcoal/90 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-charcoal"
          >
            Log in
          </Link>
          <Link
            href="/signup"
            className="rounded-full border border-charcoal/30 px-6 py-3 text-sm font-semibold transition hover:bg-charcoal/5 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-charcoal"
          >
            Sign up again
          </Link>
        </div>
      </main>
    </div>
  );
}
