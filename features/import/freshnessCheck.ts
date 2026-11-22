import "server-only";

import { z } from "zod";
import { askForJson } from "@/lib/ai/client";
import { staleCheckPrompt, staleReasonsSchema } from "@/lib/ai/freshness";
import { withAiAllowance } from "@/lib/ai/usage";
import { getHost } from "@/lib/auth/host";

/** One group of questions from the import review. Groups stay small so several can run at once. */
export const freshnessGroupSchema = z
  .array(
    z.object({
      text: z.string().min(1).max(500),
      answer: z.string().max(300),
      year: z.string().regex(/^\d{4}$/).nullable(),
    }),
  )
  .min(1)
  .max(40);

export type FreshnessGroup = z.infer<typeof freshnessGroupSchema>;

/**
 * Flags questions being imported whose answer has probably changed. Returns a reason per
 * question, or null when it looks timeless. Each group is one small AI request (1 unit).
 */
export async function checkImportFreshness(questions: FreshnessGroup): Promise<{ error: string } | { reasons: (string | null)[] }> {
  const host = await getHost();
  if (!host) return { error: "You’ve been signed out. Log in again to import." };
  const result = await withAiAllowance(host, host.orgId, "tag_topics", () =>
    askForJson(staleReasonsSchema, staleCheckPrompt(questions, new Date()), "fast"),
  );
  if ("error" in result) {
    console.error("Import out-of-date check failed", result.error);
    return { error: result.error };
  }
  const reasons: (string | null)[] = questions.map(() => null);
  for (const entry of result.data.dated) {
    if (entry.n < 1 || entry.n > questions.length) continue;
    reasons[entry.n - 1] = entry.reason.replaceAll(/\s+/g, " ").trim().slice(0, 200) || "The answer may have changed since this was written.";
  }
  return { reasons };
}
