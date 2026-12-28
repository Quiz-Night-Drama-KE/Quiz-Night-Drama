export const fromIso = (iso?: string): Date | undefined => (iso ? new Date(`${iso}T12:00:00`) : undefined)
