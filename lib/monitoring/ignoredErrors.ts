import type { ErrorEvent } from "@sentry/nextjs";

/** The live site. Vercel also serves each deploy at its own address, which isn't. */
export const PRODUCTION_HOST = "quiz-night-drama.vercel.app";

/** Turnstile 110200: the widget isn't allowed on this address (only the real domains are listed in Cloudflare). */
const TURNSTILE_DOMAIN_ERROR = /\[Cloudflare Turnstile\] Error: 110200/;

/** A Vercel address other than the live site: a deploy's own URL or a preview. */
function isOtherVercelHost(hostname: string): boolean {
  return hostname.endsWith(".vercel.app") && hostname !== PRODUCTION_HOST;
}

/**
 * Drops the Turnstile "address not allowed" error on deploy and preview addresses, where it's
 * expected (bots and Vercel's own checks load them). On the real domain it's still reported,
 * since there it would mean Turnstile is misconfigured.
 */
export function dropExpectedErrors(event: ErrorEvent, hostname: string): ErrorEvent | null {
  const messages = (event.exception?.values ?? []).map((value) => value.value ?? "");
  if (isOtherVercelHost(hostname) && messages.some((message) => TURNSTILE_DOMAIN_ERROR.test(message))) return null;
  return event;
}
