"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { isAlreadyChecked, questionFingerprint, readAiCheck } from "@/lib/ai/aiCheck";
import { checkerVerdict, withSuggestedAnswer } from "@/lib/ai/checkVerdict";
import { askForJson } from "@/lib/ai/client";
import { checkPrompt, PROMPT_VERSION } from "@/lib/ai/prompts";
import { withAiAllowance } from "@/lib/ai/usage";
import { getHost as signedInHost, type Host } from "@/lib/auth/host";
import { fromQuestionColumns, toQuestionColumns } from "@/lib/questions/storage";
import type { Question } from "@/lib/questions/types";
import { id, SIGNED_OUT } from "./aiHelpers";

const checkedSchema = z.object({
  results: z.array(z.object({ n: z.number().int(), verdict: z.enum(["ok", "unsure", "wrong"]), note: z.string(), suggested_answer: z.string() })),
});

const CHECK_BATCH = 10;

type CheckItem = { id: string; question: Question };

/** Checks one batch and stores each verdict. Returns how many were stored, or AI's error. */
async function checkBatch(host: Host, orgId: string, batch: CheckItem[]): Promise<{ stored: number } | { error: string }> {
  const result = await withAiAllowance(host, orgId, "check_answers", () =>
    askForJson(
      checkedSchema,
      checkPrompt(
        batch.map((item) => item.question),
        new Date(),
      ),
      "fast",
    ),
  );
  if ("error" in result) return { error: result.error };
  let stored = 0;
  for (const [index, item] of batch.entries()) {
    const aiCheck = checkerVerdict(
      item.question,
      result.data.results.find((entry) => entry.n === index + 1),
    );
    const { error } = await host.supabase.from("questions").update({ ai_check: aiCheck }).eq("id", item.id);
    if (!error) stored++;
  }
  return { stored };
}

/** Fact-checks answers and stores AI's verdict on each question. */
export async function checkAnswersWithAi(nightId: string, questionIds: string[]): Promise<{ error?: string; checked?: number }> {
  const ids = z.array(id).min(1).max(30).safeParse(questionIds);
  if (!id.safeParse(nightId).success || !ids.success) return { error: "Choose up to 30 questions to check." };
  const host = await signedInHost();
  if (!host) return { error: SIGNED_OUT };

  const { data: rows } = await host.supabase.from("questions").select("id, org_id, type, text, body, options, answer, ai_check").eq("night_id", nightId).in("id", ids.data);
  const orgId = rows?.[0]?.org_id;
  const questions = (rows ?? []).flatMap((row) => {
    const question = fromQuestionColumns(row);
    if (!question || question.type === "info") return [];
    // Already checked and unchanged since: reuse the verdict instead of paying again.
    if (isAlreadyChecked(readAiCheck(row.ai_check), questionFingerprint(question), PROMPT_VERSION)) return [];
    return [{ id: row.id, question }];
  });
  if (!orgId) return { error: "There’s nothing to check." };
  if (!questions.length) return { checked: 0 };

  let checked = 0;
  for (let start = 0; start < questions.length; start += CHECK_BATCH) {
    const result = await checkBatch(host, orgId, questions.slice(start, start + CHECK_BATCH));
    if ("error" in result) return checked ? { checked, error: `Checked ${checked}. ${result.error}` } : { error: result.error };
    checked += result.stored;
  }
  revalidatePath(`/library/${nightId}`);
  return { checked };
}

/** Replaces a question's answer with the one AI suggested. Range keeps the width of its accepted range. */
export async function applyAiSuggestion(nightId: string, questionId: string): Promise<{ error?: string }> {
  if (!id.safeParse(nightId).success || !id.safeParse(questionId).success) return { error: "That question couldn’t be found." };
  const host = await signedInHost();
  if (!host) return { error: SIGNED_OUT };

  const { data: row } = await host.supabase
    .from("questions")
    .select("type, text, body, options, answer, ai_check")
    .eq("id", questionId)
    .eq("night_id", nightId)
    .maybeSingle();
  const question = row ? fromQuestionColumns(row) : null;
  const aiCheck = row ? readAiCheck(row.ai_check) : null;
  if (!question || !aiCheck?.suggest) return { error: "There’s no suggested answer to use." };

  const updated = withSuggestedAnswer(question, aiCheck.suggest);
  if (!updated) return { error: "This suggestion can’t be applied automatically. Edit the question instead." };

  const { error } = await host.supabase
    .from("questions")
    .update({ answer: toQuestionColumns(updated).answer, ai_check: { ...aiCheck, applied: true } })
    .eq("id", questionId);
  if (error) return { error: "The answer couldn’t be saved. Try again." };
  revalidatePath(`/library/${nightId}`);
  return {};
}
