import "server-only";

import { connection } from "next/server";
import { getHost } from "@/lib/auth/host";

export type VenueRow = {
  id: string;
  name: string;
  /** Quiz nights of every status held at this venue.. */
  nightCount: number;
  /** Nights already played here. */
  playedCount: number;
  /** The date of the most recent played night, if any. */
  lastPlayedOn: string | null;
  /** Nights being planned here, not played yet. */
  plannedCount: number;
  /** A night here is live right now, so the venue can't be edited or deleted until it ends. */
  isLive: boolean;
};

const venueKey = (name: string) => name.trim().toLowerCase();

/**
 * Every venue of the organization, newest first, with how many nights were held at each. The
 * counts come from the database (`venue_night_stats`), so they stay right past 1,000 nights.
 * Null when it can't be loaded.
 */
export async function listVenueRows(): Promise<VenueRow[] | null> {
  await connection();
  const host = await getHost();
  if (!host) return [];
  const [{ data: venues, error }, { data: stats, error: statsError }] = await Promise.all([
    host.supabase
      .from("venues")
      .select("id, name")
      .eq("org_id", host.orgId)
      .order("created_at", { ascending: false })
      .order("name"),
    host.supabase.rpc("venue_night_stats", { stats_org_id: host.orgId }),
  ]);
  if (error || statsError) return null;
  const statsByVenue = new Map((stats ?? []).map((row) => [row.venue_key, row]));
  return (venues ?? []).map((venue) => {
    const here = statsByVenue.get(venueKey(venue.name));
    return {
      id: venue.id,
      name: venue.name,
      nightCount: here?.night_count ?? 0,
      playedCount: here?.played_count ?? 0,
      lastPlayedOn: here?.last_played_on ?? null,
      plannedCount: here?.planned_count ?? 0,
      isLive: here?.is_live ?? false,
    };
  });
}
