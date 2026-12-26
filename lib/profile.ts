import { createSupabaseServerClient } from "@/lib/supabase/server";
import { USERNAME_PATTERN } from "@/lib/profile-rules";

// Server-side only: reads profiles with the signed-in user's session.

export type Profile = {
  id: string;
  username: string;
  displayName: string;
  bio: string | null;
  joined: string; // "December 2026"
  postCount: number;
};

type ProfileRow = {
  id: string;
  username: string;
  display_name: string;
  bio: string | null;
  created_at: string;
  // Explicit FK name: posts and profiles are linked in several ways.
  posts: { count: number }[];
};

const PROFILE_COLUMNS =
  "id, username, display_name, bio, created_at, posts!posts_author_id_fkey(count)";

function toProfile(row: ProfileRow): Profile {
  return {
    id: row.id,
    username: row.username,
    displayName: row.display_name,
    bio: row.bio,
    joined: new Date(row.created_at).toLocaleDateString("en-US", {
      month: "long",
      year: "numeric",
      timeZone: "UTC",
    }),
    postCount: row.posts[0]?.count ?? 0,
  };
}

/** Returns null if no one has that username. */
export async function getProfileByUsername(
  username: string,
): Promise<Profile | null> {
  const normalized = username.toLowerCase();
  if (!USERNAME_PATTERN.test(normalized)) return null;

  const supabase = await createSupabaseServerClient();
  const { data } = await supabase
    .from("profiles")
    .select(PROFILE_COLUMNS)
    .eq("username", normalized)
    .maybeSingle()
    .overrideTypes<ProfileRow, { merge: false }>();

  return data ? toProfile(data) : null;
}

/** The signed-in user's own profile, or null if not signed in. */
export async function getMyProfile(): Promise<Profile | null> {
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;

  const { data } = await supabase
    .from("profiles")
    .select(PROFILE_COLUMNS)
    .eq("id", user.id)
    .maybeSingle()
    .overrideTypes<ProfileRow, { merge: false }>();

  return data ? toProfile(data) : null;
}
