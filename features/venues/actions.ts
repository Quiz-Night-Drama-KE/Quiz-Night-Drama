"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { type ActionResult, fieldErrors, id, SIGNED_OUT, UNIQUE_VIOLATION } from "@/lib/actions/common";
import { getHost } from "@/lib/auth/host";
import { type VenueField, type VenueInput, type VenueResult, venueSchema } from "./schema";

const NOT_FOUND = "That venue couldn’t be found.";

function refresh() {
  revalidatePath("/venues");
  revalidatePath("/nights");
}

function nameTaken(name: string): string {
  return `You already have a venue called “${name}”. If it’s archived, restore it from the Archived section.`;
}

/** Adds a venue (no id) or saves changes to one. Renaming also renames it on the nights played there. */
export async function saveVenue(venueId: string | null, input: VenueInput): Promise<VenueResult> {
  const parsed = venueSchema.safeParse(input);
  if (!parsed.success) {
    return { errors: fieldErrors<VenueField>(parsed.error.issues) };
  }
  if (venueId !== null && !id.safeParse(venueId).success) return { error: NOT_FOUND };
  const host = await getHost();
  if (!host) return { error: SIGNED_OUT };
  const { name } = parsed.data;

  if (venueId === null) {
    const { error } = await host.supabase.from("venues").insert({ org_id: host.orgId, name });
    if (error) {
      return error.code === UNIQUE_VIOLATION ? { errors: { name: nameTaken(name) } } : { error: "The venue couldn’t be saved. Try again." };
    }
    refresh();
    return {};
  }

  // The venue must belong to the host's organization (RLS would also hide any other).
  const { data: existing } = await host.supabase.from("venues").select("id").eq("id", venueId).eq("org_id", host.orgId).maybeSingle();
  if (!existing) return { error: NOT_FOUND };
  // Renaming changes the venue on its nights, so not while one of them is being played.
  const live = await liveVenueIds(host, [venueId]);
  if (!live) return { error: "The venue couldn’t be saved. Try again." };
  if (live.size) return { error: "A quiz night here is live right now. Edit the venue once the night ends." };
  const { error } = await host.supabase.rpc("update_venue", { venue_id: venueId, venue_name: name });
  if (error) {
    if (error.code === UNIQUE_VIOLATION) {
      return error.message.includes("nights_org_venue_date_key")
        ? { errors: { name: `Some quiz nights at this venue fall on the same date as nights already at “${name}”. Pick another name.` } }
        : { errors: { name: nameTaken(name) } };
    }
    return { error: "The venue couldn’t be saved. Try again." };
  }
  refresh();
  return {};
}

/** The most venues one bulk archive or restore changes. */
const MAX_BULK_VENUES = 200;

async function setArchived(venueIds: string[], archivedAt: string | null, failure: string): Promise<ActionResult> {
  const parsed = z.array(id).min(1).max(MAX_BULK_VENUES).safeParse(venueIds);
  if (!parsed.success) return { error: NOT_FOUND };
  const host = await getHost();
  if (!host) return { error: SIGNED_OUT };
  const { data, error } = await host.supabase.from("venues").update({ archived_at: archivedAt }).in("id", [...new Set(parsed.data)]).eq("org_id", host.orgId).select("id");
  if (error) return { error: failure };
  if (!data?.length) return { error: NOT_FOUND };
  refresh();
  return {};
}

const LIVE_NOW = "A quiz night here is live right now. Archive it once the night ends.";

/** Venue ids among these with a night live right now, which mustn't be archived or deleted mid-game. */
async function liveVenueIds(host: NonNullable<Awaited<ReturnType<typeof getHost>>>, venueIds: string[]): Promise<Set<string> | null> {
  const { data: live, error: liveError } = await host.supabase.from("nights").select("venue_key").eq("org_id", host.orgId).eq("status", "live");
  if (liveError) return null;
  if (!live?.length) return new Set();
  const { data: venues, error } = await host.supabase.from("venues").select("id, name").in("id", venueIds).eq("org_id", host.orgId);
  if (error) return null;
  const liveKeys = new Set(live.map((night) => night.venue_key));
  return new Set((venues ?? []).filter((venue) => liveKeys.has(venue.name.trim().toLowerCase())).map((venue) => venue.id));
}

/** Hides a venue from the pickers. Its nights and history stay. Refused while a night there is live. */
export async function archiveVenue(venueId: string): Promise<ActionResult> {
  return archiveVenues([venueId]);
}

export async function restoreVenue(venueId: string): Promise<ActionResult> {
  return setArchived([venueId], null, "The venue couldn’t be restored. Try again.");
}

/** Archives several venues at once, skipping any with a night live right now; the result says how many were. */
export async function archiveVenues(venueIds: string[]): Promise<ActionResult & { skipped?: number }> {
  const parsed = z.array(id).min(1).max(MAX_BULK_VENUES).safeParse(venueIds);
  if (!parsed.success) return { error: NOT_FOUND };
  const host = await getHost();
  if (!host) return { error: SIGNED_OUT };
  const failure = "The venues couldn’t be archived. Try again.";
  const ids = [...new Set(parsed.data)];
  const live = await liveVenueIds(host, ids);
  if (!live) return { error: failure };
  const archivable = ids.filter((venueId) => !live.has(venueId));
  if (!archivable.length) return { error: LIVE_NOW };
  const result = await setArchived(archivable, new Date().toISOString(), failure);
  return result.error || !live.size ? result : { skipped: live.size };
}

/** Restores several archived venues at once. */
export async function restoreVenues(venueIds: string[]): Promise<ActionResult> {
  return setArchived(venueIds, null, "The venues couldn’t be restored. Try again.");
}

/** Deletes a venue that no night has used. One with nights is archived instead, so history keeps its name. */
export async function deleteVenue(venueId: string): Promise<ActionResult> {
  if (!id.safeParse(venueId).success) return { error: NOT_FOUND };
  const host = await getHost();
  if (!host) return { error: SIGNED_OUT };
  const { data: venue } = await host.supabase.from("venues").select("id, name").eq("id", venueId).eq("org_id", host.orgId).maybeSingle();
  if (!venue) return { error: NOT_FOUND };
  const { count, error: countError } = await host.supabase
    .from("nights")
    .select("id", { count: "exact", head: true })
    .eq("org_id", host.orgId)
    .eq("venue_key", venue.name.trim().toLowerCase());
  if (countError) return { error: "The venue couldn’t be deleted. Try again." };
  if (count) return { error: "Quiz nights have been held here, so it can’t be deleted. Archive it instead." };
  const { error } = await host.supabase.from("venues").delete().eq("id", venueId).eq("org_id", host.orgId);
  if (error) return { error: "The venue couldn’t be deleted. Try again." };
  refresh();
  return {};
}

/**
 * Deletes several venues at once. Venues that quiz nights use are skipped (their history keeps the name),
 * and the result says how many were.
 */
export async function deleteVenues(venueIds: string[]): Promise<ActionResult & { skipped?: number }> {
  const parsed = z.array(id).min(1).max(MAX_BULK_VENUES).safeParse(venueIds);
  if (!parsed.success) return { error: NOT_FOUND };
  const host = await getHost();
  if (!host) return { error: SIGNED_OUT };
  const failure = { error: "The venues couldn’t be deleted. Try again." };
  const { data: venues, error: lookupError } = await host.supabase.from("venues").select("id, name").in("id", [...new Set(parsed.data)]).eq("org_id", host.orgId);
  if (lookupError) return failure;
  if (!venues?.length) return { error: NOT_FOUND };
  const keys = venues.map((venue) => venue.name.trim().toLowerCase());
  const { data: used, error: usedError } = await host.supabase.from("nights").select("venue_key").eq("org_id", host.orgId).in("venue_key", keys);
  if (usedError) return failure;
  const usedKeys = new Set((used ?? []).map((night) => night.venue_key));
  const deletable = venues.filter((venue) => !usedKeys.has(venue.name.trim().toLowerCase())).map((venue) => venue.id);
  const skipped = venues.length - deletable.length;
  if (!deletable.length) return { error: `Quiz nights use ${skipped === 1 ? "this venue" : "these venues"}, so ${skipped === 1 ? "it" : "they"} can’t be deleted.` };
  const { error } = await host.supabase.from("venues").delete().in("id", deletable).eq("org_id", host.orgId);
  if (error) return failure;
  refresh();
  return skipped ? { skipped } : {};
}
