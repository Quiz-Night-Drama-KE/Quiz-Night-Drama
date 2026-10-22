import { NextResponse, type NextRequest } from "next/server";
import { safeRedirectPath } from "@/lib/http/safeRedirect";
import { createClient } from "@/lib/supabase/server";
import { HOME_PATH } from "@/features/auth/routes";

/** Exchanges the code from an email link or OAuth sign-in for a session cookie. */
export async function GET(request: NextRequest) {
  const { searchParams, origin } = request.nextUrl;
  const code = searchParams.get("code");
  const next = searchParams.get("next") ?? HOME_PATH;
  // Only allow same-site paths, so the link can't redirect somewhere else.
  const safeNext = safeRedirectPath(next, HOME_PATH);

  if (code) {
    const supabase = await createClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) {
      return NextResponse.redirect(`${origin}${safeNext}`);
    }
  }

  return NextResponse.redirect(`${origin}/login?error=callback`);
}
