import { z } from "zod";

/** What AI said about a question, stored in questions.ai_check. */
export const aiCheckSchema = z.object({
  verdict: z.enum(["ok", "unsure", "wrong"]),
  note: z.string(),
  /** A replacement answer when the verdict is "wrong" and one fits the type; "" otherwise. */
  suggest: z.string().default(""),
  /** "writer" when AI flagged its own question while writing it; "checker" after Check with AI. */
  by: z.enum(["writer", "checker"]),
  /** Set once the host has used the suggested answer. */
  applied: z.boolean().optional(),
  promptVersion: z.string(),
});

export type AiCheck = z.infer<typeof aiCheckSchema>;

export function readAiCheck(value: unknown): AiCheck | null {
  const parsed = aiCheckSchema.safeParse(value);
  return parsed.success ? parsed.data : null;
}
