"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";

type SignupErrors = {
  name?: string;
  username?: string;
  email?: string;
  password?: string;
  confirmPassword?: string;
  form?: string;
};

const emailPattern = /\S+@\S+\.\S+/;
// Must match the rule in the profiles table (supabase/migrations).
const usernamePattern = /^[a-z0-9_.]{3,20}$/;

export default function SignupPage() {
  const router = useRouter();
  const [errors, setErrors] = useState<SignupErrors>({});
  const [status, setStatus] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setStatus(null);

    const formData = new FormData(event.currentTarget);
    const name = String(formData.get("name") || "").trim();
    const username = String(formData.get("username") || "")
      .trim()
      .replace(/^@/, "")
      .toLowerCase();
    const email = String(formData.get("email") || "").trim();
    const password = String(formData.get("password") || "");
    const confirmPassword = String(formData.get("confirmPassword") || "");

    const nextErrors: SignupErrors = {};

    if (!name) {
      nextErrors.name = "Please add your name.";
    } else if (name.length > 50) {
      nextErrors.name = "Keep your name under 50 characters.";
    }

    if (!username) {
      nextErrors.username = "Pick a username.";
    } else if (!usernamePattern.test(username)) {
      nextErrors.username =
        "Use 3–20 characters: letters, numbers, underscores, or periods.";
    }

    if (!email) {
      nextErrors.email = "Please enter your email.";
    } else if (!emailPattern.test(email)) {
      nextErrors.email = "Use a valid email address.";
    }

    if (!password) {
      nextErrors.password = "Create a password.";
    } else if (password.length < 8) {
      nextErrors.password = "Use at least 8 characters.";
    }

    if (!confirmPassword) {
      nextErrors.confirmPassword = "Confirm your password.";
    } else if (confirmPassword !== password) {
      nextErrors.confirmPassword = "Passwords do not match.";
    }

    setErrors(nextErrors);

    if (Object.keys(nextErrors).length > 0) {
      return;
    }

    setIsSubmitting(true);
    try {
      const supabase = createSupabaseBrowserClient();

      // Check the username is free before creating the account.
      const { data: isAvailable, error: usernameError } = await supabase.rpc(
        "username_available",
        { name: username }
      );

      if (usernameError) {
        setErrors({ form: "Couldn't check that username. Please try again." });
        return;
      }

      if (!isAvailable) {
        setErrors({ username: "That username is taken. Try another." });
        return;
      }

      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          // Read by the database trigger that creates the profile.
          data: {
            name,
            username,
          },
          emailRedirectTo: `${window.location.origin}/auth/confirm?next=/community`,
        },
      });

      if (error) {
        setErrors({ form: error.message });
        return;
      }

      if (data.session) {
        router.push("/community");
        return;
      }

      setStatus(
        "Check your email to confirm your account. After confirmation, you will land in the community."
      );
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
            href="/login"
            className="rounded-full border border-charcoal/30 px-4 py-2 text-sm font-semibold transition hover:bg-charcoal/5 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-charcoal"
          >
            Log in
          </Link>
        </div>
      </header>

      <main className="mx-auto grid w-full max-w-5xl gap-10 px-6 py-12 md:grid-cols-[1fr_1.05fr] md:items-center md:py-20">
        <section className="flex flex-col gap-6">
          <span className="text-xs font-semibold uppercase tracking-[0.3em] text-charcoal/60">
            Join Closet
          </span>
          <h1 className="font-display text-4xl leading-tight md:text-5xl">
            Start sharing your wardrobe.
          </h1>
          <p className="text-sm leading-7 text-charcoal/70 md:text-base">
            Create your account to ask for styling help, vote in polls, and
            build your style circle. You will confirm your email before jumping
            into the community.
          </p>
          <div className="relative overflow-hidden rounded-3xl bg-lilac/60 p-5 shadow-sm">
            <Image
              src="https://images.unsplash.com/photo-1483985988355-763728e1935b?auto=format&fit=crop&w=900&q=80"
              alt="Colorful wardrobe rail with curated clothing"
              className="h-56 w-full rounded-2xl object-cover"
              width={900}
              height={600}
              sizes="(min-width: 1024px) 38vw, 90vw"
            />
            <span className="absolute left-8 top-8 rounded-full bg-cream/90 px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.2em] text-charcoal">
              Style circle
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
              <label htmlFor="name" className="text-sm font-semibold">
                Name
              </label>
              <input
                id="name"
                name="name"
                type="text"
                autoComplete="name"
                aria-invalid={Boolean(errors.name)}
                aria-describedby={errors.name ? "name-error" : undefined}
                className="w-full rounded-2xl border border-charcoal/20 bg-cream/70 px-4 py-3 text-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-charcoal"
                placeholder="Avery Chen"
                disabled={isSubmitting}
              />
              {errors.name ? (
                <p id="name-error" className="text-xs text-peach" role="alert">
                  {errors.name}
                </p>
              ) : null}
            </div>

            <div className="flex flex-col gap-2">
              <label htmlFor="username" className="text-sm font-semibold">
                Username
              </label>
              <div className="flex items-center rounded-2xl border border-charcoal/20 bg-cream/70 focus-within:outline focus-within:outline-2 focus-within:outline-offset-4 focus-within:outline-charcoal">
                <span className="pl-4 text-sm text-charcoal/50" aria-hidden="true">
                  @
                </span>
                <input
                  id="username"
                  name="username"
                  type="text"
                  autoComplete="username"
                  autoCapitalize="none"
                  spellCheck={false}
                  maxLength={21}
                  aria-invalid={Boolean(errors.username)}
                  aria-describedby={
                    errors.username ? "username-error" : "username-hint"
                  }
                  className="w-full rounded-2xl bg-transparent py-3 pl-1 pr-4 text-sm focus:outline-none"
                  placeholder="avery.styles"
                  disabled={isSubmitting}
                />
              </div>
              {errors.username ? (
                <p id="username-error" className="text-xs text-peach" role="alert">
                  {errors.username}
                </p>
              ) : (
                <p id="username-hint" className="text-xs text-charcoal/60">
                  How people find and mention you. You can&apos;t use spaces.
                </p>
              )}
            </div>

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

            <div className="grid gap-5 md:grid-cols-2">
              <div className="flex flex-col gap-2">
                <label htmlFor="password" className="text-sm font-semibold">
                  Password
                </label>
                <input
                  id="password"
                  name="password"
                  type="password"
                  autoComplete="new-password"
                  aria-invalid={Boolean(errors.password)}
                  aria-describedby={errors.password ? "password-error" : undefined}
                  className="w-full rounded-2xl border border-charcoal/20 bg-cream/70 px-4 py-3 text-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-charcoal"
                  placeholder="At least 8 characters"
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

              <div className="flex flex-col gap-2">
                <label
                  htmlFor="confirmPassword"
                  className="text-sm font-semibold"
                >
                  Confirm password
                </label>
                <input
                  id="confirmPassword"
                  name="confirmPassword"
                  type="password"
                  autoComplete="new-password"
                  aria-invalid={Boolean(errors.confirmPassword)}
                  aria-describedby={
                    errors.confirmPassword ? "confirm-password-error" : undefined
                  }
                  className="w-full rounded-2xl border border-charcoal/20 bg-cream/70 px-4 py-3 text-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-charcoal"
                  placeholder="Repeat your password"
                  disabled={isSubmitting}
                />
                {errors.confirmPassword ? (
                  <p
                    id="confirm-password-error"
                    className="text-xs text-peach"
                    role="alert"
                  >
                    {errors.confirmPassword}
                  </p>
                ) : null}
              </div>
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
              {isSubmitting ? "Creating account..." : "Create my account"}
            </button>

            {status ? (
              <p className="rounded-2xl bg-sage/70 px-4 py-3 text-xs text-charcoal">
                {status}
              </p>
            ) : null}

            <p className="text-xs text-charcoal/60">
              Already have an account?{" "}
              <Link
                href="/login"
                className="font-semibold text-charcoal underline decoration-charcoal/40 underline-offset-4"
              >
                Log in
              </Link>
              .
            </p>
          </form>
        </section>
      </main>
    </div>
  );
}
