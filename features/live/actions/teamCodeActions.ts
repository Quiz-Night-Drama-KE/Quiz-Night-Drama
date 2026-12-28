"use server";

import { getHost } from "@/lib/auth/host";
import { id, SIGNED_OUT } from "./liveActionHelpers";

export type TeamCodeResult = { code: string } | { error: string };

const NOT_FOUND = "That team’s code couldn’t be found. Refresh and try again.";

export async function getTeamCode(teamId: string): Promise<TeamCodeResult> {
  if (!id.safeParse(teamId).success) return { error: NOT_FOUND };
  const host = await getHost();
  if (!host) return { error: SIGNED_OUT };
  const { data, error } = await host.supabase.rpc("host_team_code", { target_team_id: teamId });
  if (error || !data) return { error: NOT_FOUND };
  return { code: data };
}

export async function newTeamCode(teamId: string): Promise<TeamCodeResult> {
  if (!id.safeParse(teamId).success) return { error: NOT_FOUND };
  const host = await getHost();
  if (!host) return { error: SIGNED_OUT };
  const { data, error } = await host.supabase.rpc("host_new_team_code", { target_team_id: teamId });
  if (error || !data) return { error: "A new code couldn’t be made. Try again." };
  return { code: data };
}
