/** Site-wide security headers: the rest in next.config.ts, the CSP per request in proxy.ts. */

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
const supabaseSocket = supabaseUrl.replace(/^http/, "ws");
const isDev = process.env.NODE_ENV !== "production";
const TURNSTILE = "https://challenges.cloudflare.com";
/** Music questions play their clip in YouTube's privacy-enhanced player, on the host's screen only. */
const YOUTUBE_EMBED = "https://www.youtube-nocookie.com";

/**
 * Scripts: only those carrying this request's nonce (Next stamps it on its own scripts), plus
 * scripts they load ('strict-dynamic', e.g. Cloudflare Turnstile). An injected <script> has no nonce, so it
 * never runs. Set per request in proxy.ts, so every page renders per request.
 * Styles keep 'unsafe-inline': components set style attributes, which nonces can't cover, and
 * CSS can't run code.
 * Forms: logging in with Google redirects through Supabase to Google, so both are allowed.
 */
export function contentSecurityPolicy(nonce: string): string {
  return [
    "default-src 'self'",
    `script-src 'self' 'nonce-${nonce}' 'strict-dynamic'${isDev ? " 'unsafe-eval'" : ""}`,
    "style-src 'self' 'unsafe-inline'",
    `img-src 'self' data: blob: ${supabaseUrl}`,
    "font-src 'self'",
    `connect-src 'self' ${supabaseUrl} ${supabaseSocket} ${TURNSTILE}`,
    `frame-src ${TURNSTILE} ${YOUTUBE_EMBED}`,
    "worker-src 'self'",
    "manifest-src 'self'",
    "object-src 'none'",
    "base-uri 'self'",
    `form-action 'self' ${supabaseUrl} https://accounts.google.com`,
    "frame-ancestors 'none'",
    // Production only: on the dev server it would push phones on the local network to https, which isn't served.
    ...(isDev ? [] : ["upgrade-insecure-requests"]),
  ].join("; ");
}

/** A fresh, unguessable nonce for one request. */
export function createNonce(): string {
  return btoa(crypto.randomUUID());
}

export const securityHeaders = [
  { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains; preload" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=(), usb=(), interest-cohort=()" },
  { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
];
