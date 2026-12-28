export const SESSION_ONLY_COOKIE = "qnd-session-only";

type CookieOptions = { maxAge?: number; expires?: Date | number | string; [key: string]: unknown };

export function withSessionLifetime<Options extends CookieOptions>(options: Options, sessionOnly: boolean): Options {
  if (!sessionOnly) return options;
  const sessionCookie = { ...options };
  delete sessionCookie.maxAge;
  delete sessionCookie.expires;
  return sessionCookie;
}
