import "server-only";

import { connection } from "next/server";
import { getHost } from "@/lib/auth/host";
import type { SetupProgress } from "./setup";

/**
 * Which setup steps the host's organization has done, and whether the checklist was hidden.
 * Finishing every step hides it for good (see {@link rememberSetupComplete}). Steps count anything ever added (archived venues too), so archiving a venue
 * later doesn't bring the checklist back, and loading the page never writes to the database.
 * Null when it can't be loaded or there's no signed-in host: the page just goes without a checklist.
 */
export async function getSetupProgress(): Promise<SetupProgress | null> {
  await connection();
  const host = await getHost();
  if (!host) return null;
  const { supabase, orgId } = host;
  const head = { count: "exact", head: true } as const;
  const [venues, imports, played, nights, members, invitations, organization] = await Promise.all([
    supabase.from("venues").select("*", head).eq("org_id", orgId),
    supabase.from("nights").select("*", head).eq("org_id", orgId).eq("imported", true),
    supabase.from("nights").select("*", head).eq("org_id", orgId).eq("status", "played"),
    supabase.from("nights").select("*", head).eq("org_id", orgId),
    supabase.from("organization_members").select("*", head).eq("org_id", orgId),
    supabase.from("invitations").select("*", head).eq("org_id", orgId).gt("expires_at", new Date().toISOString()),
    supabase.from("organizations").select("setup_checklist_dismissed_at").eq("id", orgId).maybeSingle(),
  ]);
  if ([venues, imports, played, nights, members, invitations, organization].some((result) => result.error)) return null;
  const state = {
    hasVenue: (venues.count ?? 0) > 0,
    // A night played in the app gives the host past questions too, so importing is no longer needed.
    hasImport: (imports.count ?? 0) > 0 || (played.count ?? 0) > 0,
    hasTeam: (members.count ?? 0) > 1 || (invitations.count ?? 0) > 0,
    hasNight: (nights.count ?? 0) > 0,
  };
  return { state, isDismissed: !!organization.data?.setup_checklist_dismissed_at };
}

/**
 * Once every step is done, hides the checklist for the organization for good, so deleting imports or
 * venues later never brings the new-user guide back. Called by the page; a failure just tries again next time.
 */
export async function rememberSetupComplete(): Promise<void> {
  const host = await getHost();
  if (!host) return;
  await host.supabase.rpc("dismiss_setup_checklist", { target_org_id: host.orgId });
}
