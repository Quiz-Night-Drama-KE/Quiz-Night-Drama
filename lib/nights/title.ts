export function formatShortDate(dateIso: string): string {
  const date = new Date(`${dateIso}T12:00:00`);
  const weekday = date.toLocaleDateString("en-GB", { weekday: "short" });
  const day = date.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
  return `${weekday} ${day}`;
}

export function defaultNightTitle(venue: string, dateIso: string): string {
  const trimmedVenue = venue.trim();
  if (!dateIso) {
    return trimmedVenue;
  }
  return `${trimmedVenue || "Quiz night"}, ${formatShortDate(dateIso)}`;
}

