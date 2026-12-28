import "server-only";

import type { Host } from "@/lib/auth/host";
import { formatDay } from "./dates";

export async function venueClashErrors(host: Pick<Host, "supabase" | "orgId">, venue: string, nightDate: string, exceptNightId?: string): Promise<{ venue: string; night_date: string }> {
  return { night_date: await venueClashMessage(host, venue, nightDate, exceptNightId), venue: "Or pick another venue for this date." };
}

export async function venueClashMessage(host: Pick<Host, "supabase" | "orgId">, venue: string, nightDate: string, exceptNightId?: string): Promise<string> {
  const day = formatDay(nightDate);
  let query = host.supabase.from("nights").select("title, status").eq("org_id", host.orgId).eq("venue_key", venue.trim().toLowerCase()).eq("night_date", nightDate);
  if (exceptNightId) query = query.neq("id", exceptNightId);
  const { data } = await query.limit(1).maybeSingle();
  if (!data?.title) return `There’s already a quiz at ${venue} on ${day}. Pick another date.`;
  const where = data.status === "played" ? "under Past" : "under Coming up";
  return `“${data.title}” is already at ${venue} on ${day} (${where} in Nights). Pick another date.`;
}
