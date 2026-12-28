import { type NextRequest } from "next/server";
import { contentSecurityPolicy, createNonce } from "@/lib/http/securityHeaders";
import { isIndexablePath } from "@/lib/site/seo";
import { updateSession } from "@/lib/supabase/proxy";

export async function proxy(request: NextRequest) {
  const policy = contentSecurityPolicy(createNonce());
  const response = await updateSession(request, new Headers({ "Content-Security-Policy": policy }));
  response.headers.set("Content-Security-Policy", policy);
  if (!isIndexablePath(request.nextUrl.pathname)) {
    response.headers.set("X-Robots-Tag", "noindex");
  }
  return response;
}

export const config = {
  matcher: [
    "/((?!monitoring|_next/static|_next/image|favicon.ico|sw.js|manifest.webmanifest|.*[.](?:svg|png|jpg|jpeg|gif|webp|html)$).*)",
  ],
};
