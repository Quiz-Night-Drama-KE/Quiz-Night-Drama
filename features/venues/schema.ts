import { z } from "zod";
import type { FormResult } from "@/lib/actions/common";

export const VENUE_NAME_MAX = 80;

/** A saved venue as the form sends it. */
export const venueSchema = z.object({
  name: z.string().trim().min(1, "Enter the venue’s name.").max(VENUE_NAME_MAX, `Use ${VENUE_NAME_MAX} characters or fewer.`),
});

export type VenueField = keyof z.input<typeof venueSchema>;
export type VenueInput = Record<VenueField, string>;
export type VenueResult = FormResult<VenueField>;
