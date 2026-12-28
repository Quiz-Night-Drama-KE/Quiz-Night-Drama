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
  return `You already have a venue called “${name}”.`;
}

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

  const { data: existing } = await host.supabase.from("venues").select("id").eq("id", venueId).eq("org_id", host.orgId).maybeSingle();
  if (!existing) return { error: NOT_FOUND };
  const live = await venueIdsWithNights(host, [venueId], ["live"]);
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

const MAX_BULK_VENUES = 200;

const IN_USE = "Quiz nights have been played here, so this venue stays with their results.";

async function venueIdsWithNights(host: NonNullable<Awaited<ReturnType<typeof getHost>>>, venueIds: string[], statuses: ("live" | "played")[]): Promise<Set<string> | null> {
  const { data: live, error: liveError } = await host.supabase.from("nights").select("venue_key").eq("org_id", host.orgId).in("status", statuses);
  if (liveError) return null;
  if (!live?.length) return new Set();
  const { data: venues, error } = await host.supabase.from("venues").select("id, name").in("id", venueIds).eq("org_id", host.orgId);
  if (error) return null;
  const liveKeys = new Set(live.map((night) => night.venue_key));
  return new Set((venues ?? []).filter((venue) => liveKeys.has(venue.name.trim().toLowerCase())).map((venue) => venue.id));
}

export async function deleteVenue(venueId: string): Promise<ActionResult> {
  const result = await deleteVenues([venueId]);
  return result.error ? { error: result.error } : result.skipped ? { error: IN_USE } : {};
}

export async function deleteVenues(venueIds: string[]): Promise<ActionResult & { skipped?: number }> {
  const parsed = z.array(id).min(1).max(MAX_BULK_VENUES).safeParse(venueIds);
  if (!parsed.success) return { error: NOT_FOUND };
  const host = await getHost();
  if (!host) return { error: SIGNED_OUT };
  const failure = { error: "The venues couldn’t be deleted. Try again." };
  const ids = [...new Set(parsed.data)];
  const { data: venues, error: lookupError } = await host.supabase.from("venues").select("id").in("id", ids).eq("org_id", host.orgId);
  if (lookupError) return failure;
  if (!venues?.length) return { error: NOT_FOUND };
  const inUse = await venueIdsWithNights(host, venues.map((venue) => venue.id), ["live", "played"]);
  if (!inUse) return failure;
  const deletable = venues.map((venue) => venue.id).filter((venueId) => !inUse.has(venueId));
  if (!deletable.length) return { error: IN_USE };
  const { error } = await host.supabase.from("venues").delete().in("id", deletable).eq("org_id", host.orgId);
  if (error) return failure;
  refresh();
  return inUse.size ? { skipped: inUse.size } : {};
}
