"use server";

import { refresh } from "next/cache";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { isValidId } from "@/lib/post";
import { MAX_COMMENT_LENGTH } from "@/lib/posts";

// Shared result shape for every action on this page.
export type CommentActionResult = { error?: string };

// Everything here arrives from the browser, so it's validated again on
// the server. RLS and the database trigger are the final safety net.

export async function addComment(
  postId: string,
  body: string,
  parentId: string | null,
): Promise<CommentActionResult> {
  const text = body.trim();
  if (!text) return { error: "Write something first." };
  if (text.length > MAX_COMMENT_LENGTH) {
    return { error: `Keep it under ${MAX_COMMENT_LENGTH} characters.` };
  }
  if (!isValidId(postId) || (parentId !== null && !isValidId(parentId))) {
    return { error: "Something went wrong. Refresh and try again." };
  }

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.from("comments").insert({
    post_id: postId,
    parent_id: parentId,
    body: text,
  });

  if (error) {
    return { error: "Couldn't post your comment. Please try again." };
  }

  // Re-render the post page so the new comment appears.
  refresh();
  return {};
}

export async function deleteComment(
  commentId: string,
): Promise<CommentActionResult> {
  if (!isValidId(commentId)) {
    return { error: "Something went wrong. Refresh and try again." };
  }

  const supabase = await createSupabaseServerClient();
  // RLS only lets you delete your own comments; `count` tells us if it did.
  const { error, count } = await supabase
    .from("comments")
    .delete({ count: "exact" })
    .eq("id", commentId);

  if (error || count === 0) {
    return { error: "Couldn't delete that comment." };
  }

  refresh();
  return {};
}

export async function votePoll(
  postId: string,
  optionId: string,
): Promise<CommentActionResult> {
  if (!isValidId(postId) || !isValidId(optionId)) {
    return { error: "Something went wrong. Refresh and try again." };
  }

  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Please log in again." };

  // "Upsert": add your vote, or change it if you already voted on this
  // poll (one row per user per poll). RLS checks user_id is really you,
  // and the database checks the option belongs to this post.
  const { error } = await supabase
    .from("poll_votes")
    .upsert(
      { post_id: postId, option_id: optionId, user_id: user.id },
      { onConflict: "post_id,user_id" },
    );

  if (error) {
    return { error: "Couldn't save your vote. Please try again." };
  }

  refresh();
  return {};
}

export async function removeVote(postId: string): Promise<CommentActionResult> {
  if (!isValidId(postId)) {
    return { error: "Something went wrong. Refresh and try again." };
  }

  const supabase = await createSupabaseServerClient();
  // RLS means this can only ever delete your own vote.
  const { error } = await supabase
    .from("poll_votes")
    .delete()
    .eq("post_id", postId);

  if (error) {
    return { error: "Couldn't remove your vote. Please try again." };
  }

  refresh();
  return {};
}
