"use server";

import { askForJson } from "@/lib/ai/client";
import { withAiAllowance } from "@/lib/ai/usage";
import { getHost } from "@/lib/auth/host";
import { type AiReviewQuestion, type AiReviewResult, aiReviewInputSchema, aiReviewOutputSchema, aiReviewPrompt, readAiReview } from "@/lib/import/aiReview";

export async function reviewImportWithAi(input: {
  questions: AiReviewQuestion[];
  playedOn: string;
}): Promise<{ error: string } | { results: (AiReviewResult | null)[] }> {
  const parsed = aiReviewInputSchema.safeParse(input);
  if (!parsed.success) return { error: "These questions couldn’t be sent to AI." };
  const host = await getHost();
  if (!host) return { error: "You’ve been signed out. Log in again to import." };
  const { questions, playedOn } = parsed.data;
  const result = await withAiAllowance(host, host.orgId, "check_answers", () =>
    askForJson(aiReviewOutputSchema, aiReviewPrompt(questions, playedOn, new Date()), "fast"),
  );
  if ("error" in result) return { error: result.error };
  return { results: readAiReview(questions, result.data) };
}
