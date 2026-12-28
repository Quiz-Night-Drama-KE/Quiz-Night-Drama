import type { User } from "@supabase/supabase-js";

// fact: Only the server can write app_metadata; a session can change its own user_metadata.
export function hasPassword(user: Pick<User, "identities" | "app_metadata"> | null | undefined): boolean {
  if (!user) return false;
  return (user.identities ?? []).some((identity) => identity.provider === "email") || user.app_metadata?.has_password === true;
}

export function usesGoogle(user: Pick<User, "identities"> | null | undefined): boolean {
  return (user?.identities ?? []).some((identity) => identity.provider === "google");
}
