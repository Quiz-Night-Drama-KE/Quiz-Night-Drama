/** Noon, so the calendar day never shifts with the time zone. */
export const fromIso = (iso?: string): Date | undefined => (iso ? new Date(`${iso}T12:00:00`) : undefined)
