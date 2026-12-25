"use server";

import { revalidatePath } from "next/cache";
import { readAiCheck } from "@/lib/ai/aiCheck";
import { withSuggestedAnswer } from "@/lib/ai/checkVerdict";
import { getHost as signedInHost } from "@/lib/auth/host";
import { fromQuestionColumns, toQuestionColumns } from "@/lib/questions/storage";
import { id, SIGNED_OUT } from "./aiHelpers";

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
  revalidatePath(`/nights/${nightId}`);
  return {};
}
