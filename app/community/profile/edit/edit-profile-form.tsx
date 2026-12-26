"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { MAX_BIO_LENGTH, MAX_DISPLAY_NAME_LENGTH } from "@/lib/profile-rules";
import { updateProfile, type UpdateProfileResult } from "../actions";

const focusRing =
  "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-charcoal";

type EditProfileFormProps = {
  username: string;
  initialDisplayName: string;
  initialBio: string;
};

export function EditProfileForm({
  username,
  initialDisplayName,
  initialBio,
}: EditProfileFormProps) {
  const [displayName, setDisplayName] = useState(initialDisplayName);
  const [bio, setBio] = useState(initialBio);
  const [errors, setErrors] = useState<UpdateProfileResult["errors"]>({});
  const [isSaving, startSaving] = useTransition();

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!displayName.trim()) {
      setErrors({ displayName: "Add a display name." });
      return;
    }
    setErrors({});
    startSaving(async () => {
      // On success the action redirects to your profile, so we only
      // get a result back when something went wrong.
      const result = await updateProfile(displayName, bio);
      if (result?.errors) setErrors(result.errors);
    });
  };

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      className="flex flex-col gap-6 rounded-3xl border border-charcoal/10 bg-white/70 p-6 shadow-sm md:p-10"
    >
      <div className="flex flex-col gap-2">
        <span className="text-sm font-semibold">Username</span>
        <p className="rounded-2xl bg-charcoal/5 px-4 py-3 text-sm text-charcoal/60">
          @{username}
        </p>
        <p className="text-xs text-charcoal/50">
          Usernames can&apos;t be changed yet.
        </p>
      </div>

      <div className="flex flex-col gap-2">
        <label htmlFor="displayName" className="text-sm font-semibold">
          Display name
        </label>
        <input
          id="displayName"
          value={displayName}
          onChange={(event) => setDisplayName(event.target.value)}
          maxLength={MAX_DISPLAY_NAME_LENGTH}
          autoComplete="name"
          disabled={isSaving}
          aria-invalid={Boolean(errors?.displayName)}
          aria-describedby={
            errors?.displayName ? "displayName-error" : undefined
          }
          className={`w-full rounded-2xl border border-charcoal/20 bg-cream/70 px-4 py-3 text-sm ${focusRing}`}
        />
        {errors?.displayName ? (
          <p id="displayName-error" className="text-xs text-peach" role="alert">
            {errors.displayName}
          </p>
        ) : null}
      </div>

      <div className="flex flex-col gap-2">
        <label htmlFor="bio" className="text-sm font-semibold">
          Bio <span className="font-normal text-charcoal/50">(optional)</span>
        </label>
        <textarea
          id="bio"
          value={bio}
          onChange={(event) => setBio(event.target.value)}
          rows={3}
          maxLength={MAX_BIO_LENGTH}
          disabled={isSaving}
          placeholder="Thrifted basics, bold accessories, always in linen."
          aria-invalid={Boolean(errors?.bio)}
          aria-describedby={errors?.bio ? "bio-error bio-count" : "bio-count"}
          className={`w-full resize-y rounded-2xl border border-charcoal/20 bg-cream/70 px-4 py-3 text-sm leading-6 ${focusRing}`}
        />
        <div className="flex items-start justify-between gap-4">
          {errors?.bio ? (
            <p id="bio-error" className="text-xs text-peach" role="alert">
              {errors.bio}
            </p>
          ) : (
            <span />
          )}
          <span id="bio-count" className="shrink-0 text-xs text-charcoal/50">
            {bio.length}/{MAX_BIO_LENGTH}
          </span>
        </div>
      </div>

      {errors?.form ? (
        <p className="rounded-2xl bg-peach/20 px-4 py-3 text-sm" role="alert">
          {errors.form}
        </p>
      ) : null}

      <div className="flex flex-wrap justify-end gap-3">
        <Link
          href={`/community/u/${username}`}
          className={`rounded-full px-5 py-3 text-sm font-semibold text-charcoal/70 hover:bg-charcoal/5 ${focusRing}`}
        >
          Cancel
        </Link>
        <button
          type="submit"
          disabled={isSaving}
          className={`rounded-full bg-charcoal px-6 py-3 text-sm font-semibold text-cream transition hover:bg-charcoal/90 disabled:cursor-not-allowed disabled:opacity-60 ${focusRing}`}
        >
          {isSaving ? "Saving…" : "Save changes"}
        </button>
      </div>
    </form>
  );
}
