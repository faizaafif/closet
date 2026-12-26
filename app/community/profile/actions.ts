"use server";

import { redirect } from "next/navigation";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { MAX_BIO_LENGTH, MAX_DISPLAY_NAME_LENGTH } from "@/lib/profile-rules";

export type UpdateProfileResult = {
  errors?: { displayName?: string; bio?: string; form?: string };
};

export async function updateProfile(
  displayName: string,
  bio: string,
): Promise<UpdateProfileResult> {
  // Validate again on the server: the browser can't be trusted.
  const name = displayName.trim();
  const about = bio.trim();
  const errors: NonNullable<UpdateProfileResult["errors"]> = {};
  if (!name) errors.displayName = "Add a display name.";
  else if (name.length > MAX_DISPLAY_NAME_LENGTH)
    errors.displayName = `Keep it under ${MAX_DISPLAY_NAME_LENGTH} characters.`;
  if (about.length > MAX_BIO_LENGTH)
    errors.bio = `Keep it under ${MAX_BIO_LENGTH} characters.`;
  if (Object.keys(errors).length > 0) return { errors };

  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  // RLS only allows updating your own row; .select() tells us it happened.
  const { data, error } = await supabase
    .from("profiles")
    .update({ display_name: name, bio: about || null })
    .eq("id", user.id)
    .select("username")
    .single();

  if (error || !data) {
    return {
      errors: { form: "Couldn't save your profile. Please try again." },
    };
  }

  // Back to your profile, freshly rendered with the new details.
  redirect(`/community/u/${data.username}`);
}
