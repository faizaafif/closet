"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";

type LoginErrors = {
  email?: string;
  password?: string;
  form?: string;
};

const emailPattern = /\S+@\S+\.\S+/;

export default function LoginPage() {
  const router = useRouter();
  const [errors, setErrors] = useState<LoginErrors>({});
  const [status, setStatus] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setStatus(null);

    const formData = new FormData(event.currentTarget);
    const email = String(formData.get("email") || "").trim();
    const password = String(formData.get("password") || "");

    const nextErrors: LoginErrors = {};

    if (!email) {
      nextErrors.email = "Please enter your email.";
    } else if (!emailPattern.test(email)) {
      nextErrors.email = "Use a valid email address.";
    }

    if (!password) {
      nextErrors.password = "Enter your password.";
    }

    setErrors(nextErrors);

    if (Object.keys(nextErrors).length > 0) {
      return;
    }

    setIsSubmitting(true);
    try {
      const supabase = createSupabaseBrowserClient();
      const { error } = await supabase.auth.signInWithPassword({
        email,
        password,
      });

      if (error) {
        setErrors({ form: error.message });
        return;
      }

      setStatus("Logging you in...");
      router.push("/community");
    } catch {
      setErrors({ form: "Something went wrong. Please try again." });
    } finally {
      setIsSubmitting(false);
    }
  };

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
          <Link
            href="/signup"
            className="rounded-full border border-charcoal/30 px-4 py-2 text-sm font-semibold transition hover:bg-charcoal/5 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-charcoal"
          >
            Sign up
          </Link>
        </div>
      </header>

      <main className="mx-auto grid w-full max-w-5xl gap-10 px-6 py-12 md:grid-cols-[1fr_1.05fr] md:items-center md:py-20">
        <section className="flex flex-col gap-6">
          <span className="text-xs font-semibold uppercase tracking-[0.3em] text-charcoal/60">
            Welcome back
          </span>
          <h1 className="font-display text-4xl leading-tight md:text-5xl">
            Log in to your style circle.
          </h1>
          <p className="text-sm leading-7 text-charcoal/70 md:text-base">
            Pick up where you left off and see what your community is styling.
            This preview keeps things local while authentication is in progress.
          </p>
          <div className="relative overflow-hidden rounded-3xl bg-sage/70 p-5 shadow-sm">
            <Image
              src="https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?auto=format&fit=crop&w=900&q=80"
              alt="Folded knitwear with styling accessories"
              className="h-56 w-full rounded-2xl object-cover"
              width={900}
              height={600}
              sizes="(min-width: 1024px) 38vw, 90vw"
            />
            <span className="absolute left-8 top-8 rounded-full bg-cream/90 px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.2em] text-charcoal">
              Welcome back
            </span>
          </div>
          <Link
            href="/"
            className="text-sm font-semibold text-charcoal/70 transition hover:text-charcoal focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-charcoal"
          >
            Back to the landing page
          </Link>
        </section>

        <section className="rounded-3xl border border-charcoal/10 bg-white/70 p-6 shadow-sm md:p-10">
          <form className="flex flex-col gap-5" onSubmit={handleSubmit} noValidate>
            <div className="flex flex-col gap-2">
              <label htmlFor="email" className="text-sm font-semibold">
                Email
              </label>
              <input
                id="email"
                name="email"
                type="email"
                autoComplete="email"
                aria-invalid={Boolean(errors.email)}
                aria-describedby={errors.email ? "email-error" : undefined}
                className="w-full rounded-2xl border border-charcoal/20 bg-cream/70 px-4 py-3 text-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-charcoal"
                placeholder="you@closet.community"
                disabled={isSubmitting}
              />
              {errors.email ? (
                <p id="email-error" className="text-xs text-peach" role="alert">
                  {errors.email}
                </p>
              ) : null}
            </div>

            <div className="flex flex-col gap-2">
              <label htmlFor="password" className="text-sm font-semibold">
                Password
              </label>
              <input
                id="password"
                name="password"
                type="password"
                autoComplete="current-password"
                aria-invalid={Boolean(errors.password)}
                aria-describedby={errors.password ? "password-error" : undefined}
                className="w-full rounded-2xl border border-charcoal/20 bg-cream/70 px-4 py-3 text-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-charcoal"
                placeholder="Your password"
                disabled={isSubmitting}
              />
              {errors.password ? (
                <p
                  id="password-error"
                  className="text-xs text-peach"
                  role="alert"
                >
                  {errors.password}
                </p>
              ) : null}
            </div>

            {errors.form ? (
              <p className="rounded-2xl bg-peach/40 px-4 py-3 text-xs text-charcoal">
                {errors.form}
              </p>
            ) : null}

            <button
              type="submit"
              disabled={isSubmitting}
              className="mt-2 rounded-full bg-charcoal px-6 py-3 text-sm font-semibold text-cream transition hover:bg-charcoal/90 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-charcoal disabled:cursor-not-allowed disabled:bg-charcoal/70"
            >
              {isSubmitting ? "Logging in..." : "Log in"}
            </button>

            {status ? (
              <p className="rounded-2xl bg-sage/70 px-4 py-3 text-xs text-charcoal">
                {status}
              </p>
            ) : null}

            <p className="text-xs text-charcoal/60">
              New here?{" "}
              <Link
                href="/signup"
                className="font-semibold text-charcoal underline decoration-charcoal/40 underline-offset-4"
              >
                Create an account
              </Link>
              .
            </p>
          </form>
        </section>
      </main>
    </div>
  );
}
