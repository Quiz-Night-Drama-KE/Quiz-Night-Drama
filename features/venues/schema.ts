import { z } from "zod";
import { teamLimitsSchema } from "@/lib/live/teamLimits";

export const VENUE_NAME_MAX = 80;
export const VENUE_NOTES_MAX = 500;

/** A saved venue as the form sends it: every value is the text the host typed. */
export const venueSchema = z.object({
  name: z.string().trim().min(1, "Enter the venue’s name.").max(VENUE_NAME_MAX, `Use ${VENUE_NAME_MAX} characters or fewer.`),
  area: z.string().trim().max(VENUE_NAME_MAX, `Use ${VENUE_NAME_MAX} characters or fewer.`),
  notes: z.string().trim().max(VENUE_NOTES_MAX, `Notes can be up to ${VENUE_NOTES_MAX} characters.`),
  maxTeams: teamLimitsSchema.shape.maxTeams,
  playersPerTeam: teamLimitsSchema.shape.playersPerTeam,
});

export type VenueField = keyof z.input<typeof venueSchema>;
export type VenueInput = Record<VenueField, string>;
export type VenueResult = { errors?: Partial<Record<VenueField, string>>; error?: string };
