/** "Wed 21 Oct 2026" for an ISO date ("YYYY-MM-DD"). */
export function formatShortDate(dateIso: string): string {
  // Noon avoids the date shifting a day in timezones away from UTC.
  const date = new Date(`${dateIso}T12:00:00`);
  const weekday = date.toLocaleDateString("en-GB", { weekday: "short" });
  const day = date.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
  return `${weekday} ${day}`;
}

/**
 * The title a new quiz night gets until the host types their own,
 * e.g. "Kilimani Taproom, Wed 21 Oct 2026". dateIso is "YYYY-MM-DD".
 */
export function defaultNightTitle(venue: string, dateIso: string): string {
  const trimmedVenue = venue.trim();
  if (!dateIso) {
    return trimmedVenue;
  }
  return `${trimmedVenue || "Quiz night"}, ${formatShortDate(dateIso)}`;
}

