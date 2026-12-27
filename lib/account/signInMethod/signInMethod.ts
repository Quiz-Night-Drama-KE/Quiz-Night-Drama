import type { User } from "@supabase/supabase-js";

/**
 * Whether the account has a password. Email sign-ups do; people who joined with Google don't until they set one,
 * which the server records in app_metadata (only the server can write it, so a session can't fake it).
 */
export function hasPassword(user: Pick<User, "identities" | "app_metadata"> | null | undefined): boolean {
  if (!user) return false;
  return (user.identities ?? []).some((identity) => identity.provider === "email") || user.app_metadata?.has_password === true;
}

/** Whether the account can sign in with Google. */
export function usesGoogle(user: Pick<User, "identities"> | null | undefined): boolean {
  return (user?.identities ?? []).some((identity) => identity.provider === "google");
}
