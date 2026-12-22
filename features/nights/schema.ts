import { z } from "zod";

export const newNightSchema = z.object({
  venue: z.string().trim().min(1, "Enter the venue.").max(80, "Use 80 characters or fewer for the venue."),
  night_date: z.iso.date("Choose the date."),
  title: z.string().trim().min(1, "Add a title, or fill in the venue and date to make one."),
});

export type NewNightField = keyof z.infer<typeof newNightSchema>;

export type NewNightState = {
  errors?: Partial<Record<NewNightField | "form", string>>;
  /** Increases on each successful save, so the dialog knows to close. */
  savedCount?: number;
  /** The night just made, when the page should open it (after Duplicate). */
  nightId?: string;
};
