/**
 * The caller's IP address from the proxy headers. On Vercel, x-forwarded-for is set by the
 * platform (the first entry is the client), so it can't be spoofed by the caller.
 * With no address, callers share one "unknown" bucket, so PIN limits per IP still apply.
 */
export function clientIpFrom(headers: Pick<Headers, "get">): string {
  const forwarded = headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  return (forwarded || headers.get("x-real-ip")?.trim() || "unknown").slice(0, 64);
}
