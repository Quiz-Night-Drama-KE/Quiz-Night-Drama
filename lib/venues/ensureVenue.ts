import "server-only";

import { UNIQUE_VIOLATION } from "@/lib/actions/common";
import type { Host } from "@/lib/auth/host";

const MAX_NAME_LENGTH = 80;

/**
 * Saves a venue typed into a night's form, so it's offered from then on. A venue the organization
 * already has (even an archived one) is left as it is. Never fails the night's save.
 */
export async function ensureVenue(host: Pick<Host, "supabase" | "orgId">, name: string): Promise<void> {
  const trimmed = name.trim();
  if (!trimmed || trimmed.length > MAX_NAME_LENGTH) return;
  const { error } = await host.supabase.from("venues").insert({ org_id: host.orgId, name: trimmed });
  if (error && error.code !== UNIQUE_VIOLATION) console.error("Couldn't save the venue", error.code, error.message);
}
