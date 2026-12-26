import type { EmailOtpType } from "@supabase/supabase-js";
import { redirect } from "next/navigation";
import type { NextRequest } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";

// The confirmation email links here. We exchange the one-time value in the
// link for a session (stored as cookies), then send the user on, so they
// don't have to log in again after confirming.
export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;
  const code = searchParams.get("code");
  const tokenHash = searchParams.get("token_hash");
  const type = searchParams.get("type") as EmailOtpType | null;
  const next = safeNextPath(searchParams.get("next"));

  const supabase = await createSupabaseServerClient();

  // Default Supabase email: the link carries a `code` (PKCE flow).
  // Only works in the same browser the user signed up in.
  if (code) {
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) redirect(next);
  }

  // Custom email template: the link carries a `token_hash`.
  // Works in any browser, e.g. when the email is opened on a phone.
  if (tokenHash && type) {
    const { error } = await supabase.auth.verifyOtp({
      type,
      token_hash: tokenHash,
    });
    if (!error) redirect(next);
  }

  redirect("/auth/error");
}

// Only allow redirects to paths on this site, never to another domain
// (e.g. `next=https://evil.com` or `next=//evil.com`).
function safeNextPath(next: string | null) {
  if (next && next.startsWith("/") && !next.startsWith("//")) {
    return next;
  }
  return "/community";
}
