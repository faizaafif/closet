"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import type { CommentThread, PostComment } from "@/lib/post";
import { MAX_COMMENT_LENGTH } from "@/lib/posts";
import { addComment, deleteComment } from "./actions";

const focusRing =
  "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-charcoal";

type CommentsProps = {
  postId: string;
  threads: CommentThread[];
  commentCount: number;
};

export function Comments({ postId, threads, commentCount }: CommentsProps) {
  // Which thread's reply box is open (only one at a time).
  const [replyingTo, setReplyingTo] = useState<{
    threadId: string;
    mention: string;
  } | null>(null);

  return (
    <section aria-labelledby="comments-heading" className="flex flex-col gap-6">
      <h2 id="comments-heading" className="font-display text-2xl">
        {commentCount === 0
          ? "No styling ideas yet"
          : `${commentCount} ${commentCount === 1 ? "comment" : "comments"}`}
      </h2>

      <CommentForm
        postId={postId}
        parentId={null}
        label="Add a comment"
        placeholder="How would you style it?"
      />

      {threads.length > 0 ? (
        <ul className="flex flex-col gap-6">
          {threads.map((thread) => (
            <li key={thread.id} className="flex flex-col gap-4">
              <CommentItem
                comment={thread}
                onReply={() =>
                  setReplyingTo({
                    threadId: thread.id,
                    mention: thread.author.username,
                  })
                }
              />

              {thread.replies.length > 0 ||
              replyingTo?.threadId === thread.id ? (
                <div className="ml-4 flex flex-col gap-4 border-l-2 border-sage pl-4 md:ml-6 md:pl-6">
                  {thread.replies.length > 0 ? (
                    <ul className="flex flex-col gap-4" aria-label="Replies">
                      {thread.replies.map((reply) => (
                        <li key={reply.id}>
                          <CommentItem
                            comment={reply}
                            // Replying to a reply stays in the same thread
                            // (one level only) and mentions its author.
                            onReply={() =>
                              setReplyingTo({
                                threadId: thread.id,
                                mention: reply.author.username,
                              })
                            }
                          />
                        </li>
                      ))}
                    </ul>
                  ) : null}

                  {replyingTo?.threadId === thread.id ? (
                    <CommentForm
                      // New key per mention so the prefilled text resets.
                      key={replyingTo.mention}
                      postId={postId}
                      parentId={thread.id}
                      label={`Reply to @${replyingTo.mention}`}
                      placeholder="Write a reply"
                      initialText={`@${replyingTo.mention} `}
                      autoFocus
                      onDone={() => setReplyingTo(null)}
                    />
                  ) : null}
                </div>
              ) : null}
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-sm text-charcoal/60">
          Be the first to suggest how to wear it.
        </p>
      )}
    </section>
  );
}

function CommentItem({
  comment,
  onReply,
}: {
  comment: PostComment;
  onReply: () => void;
}) {
  const [isDeleting, startDelete] = useTransition();
  const [error, setError] = useState<string | null>(null);

  const handleDelete = () => {
    if (
      !window.confirm("Delete this comment? Replies to it will be deleted too.")
    )
      return;
    setError(null);
    startDelete(async () => {
      const result = await deleteComment(comment.id);
      if (result.error) setError(result.error);
    });
  };

  return (
    <article
      className={`flex flex-col gap-2 ${isDeleting ? "opacity-50" : ""}`}
    >
      <p className="flex flex-wrap items-baseline gap-x-2 text-sm">
        <Link
          href={`/community/u/${comment.author.username}`}
          className={`flex flex-wrap items-baseline gap-x-2 rounded hover:underline ${focusRing}`}
        >
          <span className="font-semibold">{comment.author.displayName}</span>
          <span className="text-charcoal/50">@{comment.author.username}</span>
        </Link>
        <span className="text-charcoal/40" aria-hidden="true">
          ·
        </span>
        <span className="text-charcoal/50">{comment.postedAgo}</span>
      </p>
      <p className="whitespace-pre-line text-sm leading-6 text-charcoal/85">
        {comment.body}
      </p>
      <div className="flex gap-4 text-xs font-semibold text-charcoal/60">
        <button
          type="button"
          onClick={onReply}
          className={`hover:text-charcoal ${focusRing}`}
        >
          Reply
        </button>
        {comment.isOwn ? (
          <button
            type="button"
            onClick={handleDelete}
            disabled={isDeleting}
            className={`hover:text-charcoal ${focusRing}`}
          >
            {isDeleting ? "Deleting…" : "Delete"}
          </button>
        ) : null}
      </div>
      {error ? (
        <p className="text-xs text-charcoal/70" role="alert">
          {error}
        </p>
      ) : null}
    </article>
  );
}

type CommentFormProps = {
  postId: string;
  parentId: string | null;
  label: string;
  placeholder: string;
  initialText?: string;
  autoFocus?: boolean;
  onDone?: () => void; // close the reply box after posting / cancelling
};

function CommentForm({
  postId,
  parentId,
  label,
  placeholder,
  initialText = "",
  autoFocus = false,
  onDone,
}: CommentFormProps) {
  const [text, setText] = useState(initialText);
  const [error, setError] = useState<string | null>(null);
  const [isPosting, startPosting] = useTransition();
  const inputId = parentId ? `reply-${parentId}` : "new-comment";

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!text.trim()) {
      setError("Write something first.");
      return;
    }
    setError(null);
    startPosting(async () => {
      const result = await addComment(postId, text, parentId);
      if (result.error) {
        setError(result.error);
        return;
      }
      setText("");
      onDone?.();
    });
  };

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-2" noValidate>
      <label htmlFor={inputId} className="sr-only">
        {label}
      </label>
      <textarea
        id={inputId}
        value={text}
        onChange={(event) => setText(event.target.value)}
        onKeyDown={(event) => {
          // Ctrl/Cmd + Enter posts, like most comment boxes.
          if (event.key === "Enter" && (event.metaKey || event.ctrlKey)) {
            event.currentTarget.form?.requestSubmit();
          }
        }}
        rows={parentId ? 2 : 3}
        maxLength={MAX_COMMENT_LENGTH}
        placeholder={placeholder}
        autoFocus={autoFocus}
        disabled={isPosting}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? `${inputId}-error` : undefined}
        className={`w-full resize-y rounded-2xl border border-charcoal/20 bg-cream/70 px-4 py-3 text-sm leading-6 ${focusRing}`}
      />
      {error ? (
        <p
          id={`${inputId}-error`}
          className="text-xs text-charcoal/70"
          role="alert"
        >
          {error}
        </p>
      ) : null}
      <div className="flex items-center justify-end gap-3">
        {onDone ? (
          <button
            type="button"
            onClick={onDone}
            disabled={isPosting}
            className={`rounded-full px-4 py-2 text-sm font-semibold text-charcoal/70 hover:bg-charcoal/5 ${focusRing}`}
          >
            Cancel
          </button>
        ) : null}
        <button
          type="submit"
          disabled={isPosting}
          className={`rounded-full bg-charcoal px-5 py-2 text-sm font-semibold text-cream transition hover:bg-charcoal/90 disabled:cursor-not-allowed disabled:opacity-60 ${focusRing}`}
        >
          {isPosting ? "Posting…" : parentId ? "Reply" : "Comment"}
        </button>
      </div>
    </form>
  );
}
