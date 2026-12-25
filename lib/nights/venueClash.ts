import "server-only";

import type { Host } from "@/lib/auth/host";

/** The venue and date fields' errors for a clash: the date names the night already there, the venue offers the way out. */
export async function venueClashErrors(host: Pick<Host, "supabase" | "orgId">, venue: string, nightDate: string, exceptNightId?: string): Promise<{ venue: string; night_date: string }> {
  return { night_date: await venueClashMessage(host, venue, nightDate, exceptNightId), venue: "Or pick another venue for this date." };
}

/**
 * Why a night can't go at this venue on this date: one quiz per venue per day, and the existing one is named so
 * the host can find it (a copy made earlier may carry an automatic title they don't recognise).
 */
export async function venueClashMessage(host: Pick<Host, "supabase" | "orgId">, venue: string, nightDate: string, exceptNightId?: string): Promise<string> {
  const day = new Date(`${nightDate}T12:00:00`).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
  let query = host.supabase.from("nights").select("title, status").eq("org_id", host.orgId).eq("venue_key", venue.trim().toLowerCase()).eq("night_date", nightDate);
  if (exceptNightId) query = query.neq("id", exceptNightId);
  const { data } = await query.limit(1).maybeSingle();
  if (!data?.title) return `There’s already a quiz at ${venue} on ${day}. Pick another date.`;
  const where = data.status === "played" ? "under Past" : "under Coming up";
  return `“${data.title}” is already at ${venue} on ${day} (${where} in Nights). Pick another date.`;
}
