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
  /** What the question looked like when checked, so an unchanged question isn't checked (and paid for) twice. */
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

/** A stable description of a question's content, for spotting unchanged questions. */
export function questionFingerprint(question: unknown): string {
  return JSON.stringify(question);
}

/** True when the checker already judged this exact question with the current prompt. */
export function isAlreadyChecked(
  check: AiCheck | null,
  fingerprint: string,
  promptVersion: string,
): boolean {
  return (
    check?.by === "checker" &&
    check.promptVersion === promptVersion &&
    check.fingerprint === fingerprint
  );
}
