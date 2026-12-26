"use server";

import { refresh } from "next/cache";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { isValidId } from "@/lib/post";
import { MAX_COMMENT_LENGTH } from "@/lib/posts";

export type CommentActionResult = { error?: string };

// Everything here arrives from the browser, so it's validated again on
// the server. RLS and the database trigger are the final safety net.

export async function addComment(
  postId: string,
  body: string,
  parentId: string | null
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

export async function deleteComment(commentId: string): Promise<CommentActionResult> {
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
