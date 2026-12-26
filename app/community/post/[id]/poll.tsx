"use client";

import { useState, useTransition } from "react";
import type { Poll as PollData } from "@/lib/post";
import { removeVote, votePoll } from "./actions";

const focusRing =
  "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-charcoal";

type PollProps = {
  postId: string;
  poll: PollData;
};

export function Poll({ postId, poll }: PollProps) {
  const [isSaving, startSaving] = useTransition();
  const [error, setError] = useState<string | null>(null);

  const run = (action: () => Promise<{ error?: string }>) => {
    setError(null);
    startSaving(async () => {
      const result = await action();
      if (result.error) setError(result.error);
    });
  };

  const handleVote = (optionId: string) => {
    if (optionId === poll.myVoteOptionId) return; // already your vote
    run(() => votePoll(postId, optionId));
  };

  return (
    <section
      aria-labelledby="poll-heading"
      aria-busy={isSaving}
      className="flex flex-col gap-3 rounded-3xl bg-lilac/40 p-5 md:p-6"
    >
      <div className="flex items-baseline justify-between gap-4">
        <h2
          id="poll-heading"
          className="text-xs font-semibold uppercase tracking-[0.3em] text-charcoal/70"
        >
          Poll
        </h2>
        <p className="text-xs text-charcoal/60">
          {poll.totalVotes} {poll.totalVotes === 1 ? "vote" : "votes"}
        </p>
      </div>

      <ul className="flex flex-col gap-2">
        {poll.options.map((option) => {
          const isMine = option.id === poll.myVoteOptionId;
          const percent =
            poll.totalVotes === 0
              ? 0
              : Math.round((option.votes / poll.totalVotes) * 100);

          return (
            <li key={option.id}>
              <button
                type="button"
                onClick={() => handleVote(option.id)}
                disabled={isSaving}
                aria-pressed={isMine}
                className={`relative flex w-full items-center justify-between gap-4 overflow-hidden rounded-2xl border px-4 py-3 text-left text-sm transition disabled:cursor-wait ${
                  isMine
                    ? "border-charcoal bg-white"
                    : "border-charcoal/15 bg-white/70 hover:border-charcoal/40"
                } ${focusRing}`}
              >
                {/* Result bar, drawn behind the text */}
                {poll.showResults ? (
                  <span
                    aria-hidden="true"
                    className={`absolute inset-y-0 left-0 transition-all duration-500 ${
                      isMine ? "bg-sage" : "bg-charcoal/10"
                    }`}
                    style={{ width: `${percent}%` }}
                  />
                ) : null}
                <span className="relative font-semibold">
                  {option.label}
                  {isMine ? (
                    <span className="ml-2 text-xs font-normal text-charcoal/60">
                      Your vote
                    </span>
                  ) : null}
                </span>
                {poll.showResults ? (
                  <span className="relative shrink-0 text-xs font-semibold text-charcoal/70">
                    {percent}%
                    <span className="sr-only">
                      , {option.votes} {option.votes === 1 ? "vote" : "votes"}
                    </span>
                  </span>
                ) : null}
              </button>
            </li>
          );
        })}
      </ul>

      <div className="flex items-center justify-between gap-4 text-xs text-charcoal/60">
        <p>
          {poll.myVoteOptionId
            ? "Tap another option to change your vote."
            : poll.showResults
              ? "You can see results because it's your post."
              : "Vote to see the results."}
        </p>
        {poll.myVoteOptionId ? (
          <button
            type="button"
            onClick={() => run(() => removeVote(postId))}
            disabled={isSaving}
            className={`shrink-0 font-semibold hover:text-charcoal ${focusRing}`}
          >
            Remove vote
          </button>
        ) : null}
      </div>

      {error ? (
        <p className="text-xs text-charcoal/80" role="alert">
          {error}
        </p>
      ) : null}
    </section>
  );
}
