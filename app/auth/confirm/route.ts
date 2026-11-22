import type { EmailOtpType } from "@supabase/supabase-js";
import { NextResponse, type NextRequest } from "next/server";
import { safeRedirectPath } from "@/lib/http/safeRedirect";
import { HOME_PATH } from "@/features/auth/routes";
import { createClient } from "@/lib/supabase/server";

const TYPES = new Set<EmailOtpType>(["invite", "signup", "recovery", "email_change", "email"]);

/**
 * Links in our branded auth emails land here with a one-time token hash, which signs the
 * person in on the server. (Invites have no PKCE code, so /auth/callback can't handle them.)
 */
export async function GET(request: NextRequest) {
  const { searchParams, origin } = request.nextUrl;
  const tokenHash = searchParams.get("token_hash");
  const type = searchParams.get("type") as EmailOtpType | null;
  const next = searchParams.get("next") ?? HOME_PATH;
  const safeNext = safeRedirectPath(next, HOME_PATH);

  if (tokenHash && type && TYPES.has(type)) {
    const supabase = await createClient();
    const { data, error } = await supabase.auth.verifyOtp({ type, token_hash: tokenHash });
    if (!error) {
      if (type !== "email_change") return NextResponse.redirect(`${origin}${safeNext}`);
      // Secure email change sends a link to each address: until both are clicked, new_email is still pending.
      const destination = new URL(safeNext, origin);
      destination.searchParams.set("email_change", data.user?.new_email ? "half" : "done");
      return NextResponse.redirect(destination);
    }
  }
  return NextResponse.redirect(`${origin}/login?error=callback`);
}
