import { z } from "zod";

export const newNightSchema = z.object({
  venue: z.string().trim().min(1, "Enter the venue.").max(80, "Use 80 characters or fewer for the venue."),
  night_date: z.iso.date("Choose the date."),
  title: z.string().trim().min(1, "Add a title, or fill in the venue and date to make one."),
  /** How long teams get per question, for the whole night. */
  question_seconds: z.coerce
    .number({ message: "Enter the seconds per question." })
    .int("Use a whole number of seconds.")
    .min(5, "Give teams at least 5 seconds.")
    .max(300, "Keep it to 300 seconds (5 minutes) or less."),
  /** Double points on the night's last question. Sent as "on" when ticked. */
  final_bonus: z.preprocess((value) => value === "on", z.boolean()),
});

/** Seconds per question when the host doesn't change it. */
export const DEFAULT_QUESTION_SECONDS = 30;

export type NewNightField = keyof z.infer<typeof newNightSchema>;

export type NewNightState = {
  errors?: Partial<Record<NewNightField | "form", string>>;
  /** Increases on each successful save, so the dialog knows to close. */
  savedCount?: number;
};
