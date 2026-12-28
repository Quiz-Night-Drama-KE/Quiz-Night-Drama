import { createServerClient } from "@supabase/ssr";
import type { Database } from "@/lib/database.types";
import { isPublicPath } from "@/lib/auth/routes";
import { SESSION_ONLY_COOKIE, withSessionLifetime } from "./sessionLifetime";
import { NextResponse, type NextRequest } from "next/server";

export async function updateSession(request: NextRequest, extraRequestHeaders = new Headers()) {
  const next = () => {
    const requestHeaders = new Headers(request.headers);
    extraRequestHeaders.forEach((value, key) => requestHeaders.set(key, value));
    return NextResponse.next({ request: { headers: requestHeaders } });
  };
  let supabaseResponse = next();
  const isSessionOnly = request.cookies.has(SESSION_ONLY_COOKIE);

  const supabase = createServerClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet, headers) {
          cookiesToSet.forEach(({ name, value }) =>
            request.cookies.set(name, value),
          );
          supabaseResponse = next();
          cookiesToSet.forEach(({ name, value, options }) =>
            supabaseResponse.cookies.set(name, value, withSessionLifetime(options, isSessionOnly)),
          );
          Object.entries(headers).forEach(([key, value]) =>
            supabaseResponse.headers.set(key, value),
          );
        },
      },
    },
  );

  // fact: Code between createServerClient and getClaims() can sign users out at random (Supabase docs).
  const { data } = await supabase.auth.getClaims();

  if (!data && !isPublicPath(request.nextUrl.pathname)) {
    const loginUrl = request.nextUrl.clone();
    loginUrl.pathname = "/login";
    loginUrl.search = "";
    const redirect = NextResponse.redirect(loginUrl);
    supabaseResponse.cookies.getAll().forEach((cookie) => redirect.cookies.set(cookie));
    supabaseResponse.headers.forEach((value, key) => {
      if (/^(cache-control|expires|pragma)$/i.test(key)) redirect.headers.set(key, value);
    });
    return redirect;
  }

  // fact: Only this response carries the refreshed cookies; returning another signs the user out.
  return supabaseResponse;
}
