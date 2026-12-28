import { NextResponse, type NextRequest } from "next/server";
import { safeRedirectPath } from "@/lib/http/safeRedirect";
import { createClient } from "@/lib/supabase/server";
import { HOME_PATH } from "@/lib/auth/routes";

export async function GET(request: NextRequest) {
  const { searchParams, origin } = request.nextUrl;
  const code = searchParams.get("code");
  const next = searchParams.get("next") ?? HOME_PATH;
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
