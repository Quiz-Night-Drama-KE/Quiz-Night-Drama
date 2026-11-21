import "server-only";

import { connection } from "next/server";
import { getHost } from "@/lib/auth/host";

export type VenueRow = {
  id: string;
  name: string;
  area: string | null;
  notes: string | null;
  defaultMaxTeams: number | null;
  defaultPlayersPerTeam: number | null;
  archivedAt: string | null;
  /** Quiz nights of every status held at this venue; a venue with none can be deleted. */
  nightCount: number;
  /** Nights already played here. */
  playedCount: number;
  /** The date of the most recent played night, if any. */
  lastPlayedOn: string | null;
};

const venueKey = (name: string) => name.trim().toLowerCase();

/** Every venue of the organization, active and archived, with how many nights were held at each. Null when it can't be loaded. */
export async function listVenueRows(): Promise<VenueRow[] | null> {
  await connection();
  const host = await getHost();
  if (!host) return [];
  const [{ data: venues, error }, { data: nights, error: nightsError }] = await Promise.all([
    host.supabase
      .from("venues")
      .select("id, name, area, notes, default_max_teams, default_players_per_team, archived_at")
      .eq("org_id", host.orgId)
      .order("name"),
    host.supabase.from("nights").select("venue_key, night_date, status").eq("org_id", host.orgId).not("venue_key", "is", null),
  ]);
  if (error || nightsError) return null;
  return (venues ?? []).map((venue) => {
    const here = (nights ?? []).filter((night) => night.venue_key === venueKey(venue.name));
    const played = here.filter((night) => night.status === "played");
    return {
      id: venue.id,
      name: venue.name,
      area: venue.area,
      notes: venue.notes,
      defaultMaxTeams: venue.default_max_teams,
      defaultPlayersPerTeam: venue.default_players_per_team,
      archivedAt: venue.archived_at,
      nightCount: here.length,
      playedCount: played.length,
      lastPlayedOn: played.map((night) => night.night_date).sort().at(-1) ?? null,
    };
  });
}
