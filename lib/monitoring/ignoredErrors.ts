import type { ErrorEvent } from "@sentry/nextjs";

export const PRODUCTION_HOST = "quiz-night-drama.vercel.app";

// fact: Turnstile 110200 means the widget isn't allowed on this address.
const TURNSTILE_DOMAIN_ERROR = /\[Cloudflare Turnstile\] Error: 110200/;

function isOtherVercelHost(hostname: string): boolean {
  return hostname.endsWith(".vercel.app") && hostname !== PRODUCTION_HOST;
}

export function dropExpectedErrors(event: ErrorEvent, hostname: string): ErrorEvent | null {
  const messages = (event.exception?.values ?? []).map((value) => value.value ?? "");
  if (isOtherVercelHost(hostname) && messages.some((message) => TURNSTILE_DOMAIN_ERROR.test(message))) return null;
  return event;
}
