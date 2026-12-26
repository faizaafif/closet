"use client";

import { useState, useTransition } from "react";
import { savePost, unsavePost } from "./actions";

type SaveButtonProps = {
  postId: string;
  initialSaved: boolean;
  // "icon": round bookmark button for feed cards.
  // "full": icon + "Save"/"Saved" text for the post page.
  variant?: "icon" | "full";
};

export function SaveButton({
  postId,
  initialSaved,
  variant = "icon",
}: SaveButtonProps) {
  const [isSaved, setIsSaved] = useState(initialSaved);
  const [error, setError] = useState(false);
  const [isPending, startTransition] = useTransition();

  const handleClick = () => {
    const next = !isSaved;
    // Optimistic update: flip the button immediately, then tell the server.
    // If the server says no, flip it back.
    setIsSaved(next);
    setError(false);
    startTransition(async () => {
      const result = next ? await savePost(postId) : await unsavePost(postId);
      if (result.error) {
        setIsSaved(!next);
        setError(true);
      }
    });
  };

  const label = isSaved ? "Remove from saved" : "Save post";

  return (
    <button
      type="button"
      onClick={handleClick}
      disabled={isPending}
      aria-pressed={isSaved}
      aria-label={variant === "icon" ? label : undefined}
      title={error ? "Couldn't update. Try again." : label}
      className={`flex items-center gap-2 rounded-full transition disabled:cursor-wait focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-charcoal ${
        variant === "icon"
          ? "h-9 w-9 justify-center bg-cream/90 shadow-sm hover:bg-cream"
          : `border px-4 py-2 text-sm font-semibold ${
              isSaved
                ? "border-charcoal bg-charcoal text-cream hover:bg-charcoal/90"
                : "border-charcoal/30 hover:bg-charcoal/5"
            }`
      } ${error ? "ring-2 ring-peach" : ""}`}
    >
      <BookmarkIcon filled={isSaved} />
      {variant === "full" ? <span>{isSaved ? "Saved" : "Save"}</span> : null}
    </button>
  );
}

function BookmarkIcon({ filled }: { filled: boolean }) {
  return (
    <svg
      viewBox="0 0 24 24"
      width="18"
      height="18"
      aria-hidden="true"
      fill={filled ? "currentColor" : "none"}
      stroke="currentColor"
      strokeWidth="2"
      strokeLinejoin="round"
    >
      <path d="M6 3h12v18l-6-4.5L6 21z" />
    </svg>
  );
}
