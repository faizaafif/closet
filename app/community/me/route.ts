import { redirect } from "next/navigation";
import { getMyProfile } from "@/lib/profile";

// "/community/me" → your own profile page. Lets the header link to your
// profile without having to look up your username on every page.
export async function GET() {
  const profile = await getMyProfile();
  if (!profile) {
    redirect("/login");
  }
  redirect(`/community/u/${profile.username}`);
}
