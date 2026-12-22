/**
 * "Keep me signed in" unticked: the sign-in cookies become browser-session cookies, so closing the
 * browser on a shared venue laptop signs the host out. This marker cookie (itself a session cookie)
 * remembers the choice, so every later session refresh keeps the cookies short-lived too.
 */
export const SESSION_ONLY_COOKIE = "qnd-session-only";

type CookieOptions = { maxAge?: number; expires?: Date | number | string; [key: string]: unknown };

/** The cookie options to write, without a lifetime when the host chose not to stay signed in. */
export function withSessionLifetime<Options extends CookieOptions>(options: Options, sessionOnly: boolean): Options {
  if (!sessionOnly) return options;
  const sessionCookie = { ...options };
  delete sessionCookie.maxAge;
  delete sessionCookie.expires;
  return sessionCookie;
}
