import { redirect } from "next/navigation";
import { createSupabaseServerClient } from "@/lib/supabase/server";

async function handleLogout() {
  "use server";
  const serverClient = await createSupabaseServerClient();
  await serverClient.auth.signOut();
  redirect("/login");
}

export function LogoutButton() {
  return (
    <form action={handleLogout}>
      <button
        type="submit"
        className="rounded-full border border-charcoal/30 px-4 py-2 text-sm font-semibold transition hover:bg-charcoal/5 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-charcoal"
      >
        Log out
      </button>
    </form>
  );
}
