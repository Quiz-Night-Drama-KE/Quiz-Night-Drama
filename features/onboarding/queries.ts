import "server-only";

import { connection } from "next/server";
import { getHost } from "@/lib/auth/host";
import type { SetupProgress } from "./setup";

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
    hasImport: (imports.count ?? 0) > 0 || (played.count ?? 0) > 0,
    hasTeam: (members.count ?? 0) > 1 || (invitations.count ?? 0) > 0,
    hasNight: (nights.count ?? 0) > 0,
  };
  return { state, isDismissed: !!organization.data?.setup_checklist_dismissed_at };
}

export async function rememberSetupComplete(): Promise<void> {
  const host = await getHost();
  if (!host) return;
  await host.supabase.rpc("dismiss_setup_checklist", { target_org_id: host.orgId });
}
