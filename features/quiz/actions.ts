"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { fromQuestionColumns, toQuestionColumns } from "@/lib/questions/storage";
import { questionSchema } from "@/lib/questions/schema";
import type { Question } from "@/lib/questions/types";
import { findQuestionProblem } from "@/lib/questions/validate";
import { getHost } from "@/lib/auth/host";

import { id, SIGNED_OUT } from "@/lib/actions/common";

/**
 * Saves a new answer for a past quiz's question. Only the answer can change here:
 * the question's text, type and options come from what's stored.
 */
export async function updateAnswer(nightId: string, questionId: string, edited: Question): Promise<{ error?: string }> {
  const parsed = questionSchema.safeParse(edited);
  if (!id.safeParse(nightId).success || !id.safeParse(questionId).success || !parsed.success) {
    return { error: "That answer isn’t valid. Check it and try again." };
  }
  const host = await getHost();
  if (!host) return { error: SIGNED_OUT };
  const { supabase } = host;

  const { data: row } = await supabase
    .from("questions")
    .select("type, text, body, options, answer")
    .eq("id", questionId)
    .eq("night_id", nightId)
    .maybeSingle();
  const stored = row ? fromQuestionColumns(row) : null;
  if (!stored) return { error: "This question couldn’t be found. Reload the page and try again." };
  if (stored.type !== parsed.data.type) return { error: "Only the answer can be changed here." };

  // Keep the stored question and options; take only the answer fields from the edit.
  const updated = { ...(parsed.data as Question), text: stored.text, ...("options" in stored ? { options: stored.options } : {}) } as Question;
  const problem = findQuestionProblem(updated);
  if (problem) return { error: problem };

  const { error } = await supabase.from("questions").update({ answer: toQuestionColumns(updated).answer }).eq("id", questionId);
  if (error) return { error: "The answer couldn’t be saved. Try again." };
  // The same night shows under Past quizzes (imported) or Plan (run in the app).
  revalidatePath(`/past-quizzes/${nightId}`);
  revalidatePath(`/plan/${nightId}`);
  return {};
}

export async function deletePastQuiz(nightId: string): Promise<{ error?: string }> {
  const host = await getHost();
  if (!host) return { error: SIGNED_OUT };
  const { supabase } = host;
  const { data: night } = await supabase.from("nights").select("imported").eq("id", id.parse(nightId)).maybeSingle();
  // Its questions go with it (on delete cascade).
  const { error } = await supabase.from("nights").delete().eq("id", id.parse(nightId)).eq("status", "played");
  if (error) return { error: "The quiz couldn’t be deleted. Try again." };
  // Back to where it was listed: Past quizzes for an import, Plan for a night run in the app.
  const home = night?.imported === false ? "/plan" : "/past-quizzes";
  revalidatePath(home);
  redirect(home);
}
