import type { VenueRow } from "./queries";

/** Why a venue can't be deleted: quiz nights (drafts included) use it, so their history would break. */
export function deleteBlocker(venue: Pick<VenueRow, "nightCount">): string {
  if (venue.nightCount === 0) return "";
  const nights = `${venue.nightCount} quiz night${venue.nightCount === 1 ? " uses" : "s use"}`;
  return `${nights} this venue, so it can’t be deleted. Archive it instead to hide it from the venue picker.`;
}
