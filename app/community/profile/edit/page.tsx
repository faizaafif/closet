import { Suspense } from "react";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { getMyProfile } from "@/lib/profile";
import { CommunityHeader } from "../../community-header";
import { EditProfileForm } from "./edit-profile-form";

export const metadata = {
  title: "Edit profile · closet",
};

export default function EditProfilePage() {
  return (
    <div className="min-h-screen bg-cream text-charcoal">
      <CommunityHeader current="profile" />
      <main className="mx-auto flex w-full max-w-2xl flex-col gap-8 px-6 py-12 md:py-16">
        <div className="flex flex-col gap-3">
          <span className="text-xs font-semibold uppercase tracking-[0.3em] text-charcoal/60">
            Edit profile
          </span>
          <h1 className="font-display text-4xl leading-tight md:text-5xl">
            How you show up.
          </h1>
        </div>
        <Suspense
          fallback={
            <div
              className="h-96 animate-pulse rounded-3xl bg-charcoal/10"
              aria-busy="true"
              aria-label="Loading profile"
            />
          }
        >
          <EditSection />
        </Suspense>
      </main>
    </div>
  );
}

async function EditSection() {
  await connection();
  const profile = await getMyProfile();
  if (!profile) {
    redirect("/login");
  }

  return (
    <EditProfileForm
      username={profile.username}
      initialDisplayName={profile.displayName}
      initialBio={profile.bio ?? ""}
    />
  );
}
