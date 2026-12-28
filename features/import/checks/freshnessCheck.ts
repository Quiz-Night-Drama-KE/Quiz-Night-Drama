import "server-only";

import { z } from "zod";
import { askForJson } from "@/lib/ai/client";
import { staleCheckPrompt, staleReasonsSchema } from "@/lib/ai/freshness";
import { withAiAllowance } from "@/lib/ai/usage";
import { getHost } from "@/lib/auth/host";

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

export type FreshnessFailure = { error: string; reason: "signed_out" | "limited" | "ai_failed" };

export async function checkImportFreshness(questions: FreshnessGroup): Promise<FreshnessFailure | { reasons: (string | null)[] }> {
  const host = await getHost();
  if (!host) return { error: "You’ve been signed out. Log in again to import.", reason: "signed_out" };
  const result = await withAiAllowance(host, host.orgId, "tag_topics", () =>
    askForJson(staleReasonsSchema, staleCheckPrompt(questions, new Date()), "fast"),
  );
  if ("error" in result) {
    if (result.limited) return { error: result.error, reason: "limited" };
    console.error("Import out-of-date check failed", result.error);
    return { error: result.error, reason: "ai_failed" };
  }
  const reasons: (string | null)[] = questions.map(() => null);
  for (const entry of result.data.dated) {
    if (entry.n < 1 || entry.n > questions.length) continue;
    reasons[entry.n - 1] = entry.reason.replaceAll(/\s+/g, " ").trim().slice(0, 200) || "The answer may have changed since this was written.";
  }
  return { reasons };
}
