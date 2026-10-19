import { z } from "zod";

export const roundSchema = z.object({
  topic: z.string().trim().min(1, "Give the round a topic."),
  planned_count: z.coerce
    .number({ error: "Enter how many questions, from 1 to 21." })
    .int("Enter a whole number of questions.")
    .min(1, "A round needs at least 1 question.")
    .max(21, "A round can have up to 21 questions."),
  ai_notes: z.string().trim().max(500, "Keep notes under 500 characters."),
});

export type RoundFormState = {
  errors?: Partial<Record<keyof z.infer<typeof roundSchema> | "form", string>>;
  savedCount?: number;
};
