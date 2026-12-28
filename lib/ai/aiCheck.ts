import { z } from "zod";

export const aiCheckSchema = z.object({
  verdict: z.enum(["ok", "unsure", "wrong"]),
  note: z.string(),
  suggest: z.string().default(""),
  by: z.enum(["writer", "checker"]),
  applied: z.boolean().optional(),
  promptVersion: z.string(),
  fingerprint: z.string().optional(),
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
