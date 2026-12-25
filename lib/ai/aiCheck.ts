import { z } from "zod";

/** What AI said about a question, stored in questions.ai_check. */
export const aiCheckSchema = z.object({
  verdict: z.enum(["ok", "unsure", "wrong"]),
  note: z.string(),
  /** A replacement answer when the verdict is "wrong" and one fits the type; "" otherwise. */
  suggest: z.string().default(""),
  /** "writer" when AI flagged its own question while writing it; "checker" on older checked questions. */
  by: z.enum(["writer", "checker"]),
  /** Set once the host has used the suggested answer. */
  applied: z.boolean().optional(),
  promptVersion: z.string(),
  /** What the question looked like when a checker judged it; only on older rows. */
  fingerprint: z.string().optional(),
  /**
   * Set on a question reused from the bank that AI thinks may be out of date: why, and a
   * suggested timeless rewording (or null). The host decides what to do; AI never edits it.
   */
  outOfDate: z
    .object({
      reason: z.string(),
      rewrite: z
        .object({ question: z.string(), answer: z.string() })
        .nullable(),
    })
    .optional(),
});

export type AiCheck = z.infer<typeof aiCheckSchema>;

export function readAiCheck(value: unknown): AiCheck | null {
  const parsed = aiCheckSchema.safeParse(value);
  return parsed.success ? parsed.data : null;
}
