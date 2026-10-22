"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { fromQuestionColumns, toQuestionColumns } from "@/lib/questions/storage";
import { questionSchema } from "@/lib/questions/schema";
import type { Question } from "@/lib/questions/types";
import { findQuestionProblem } from "@/lib/questions/validate";
import { getHost } from "@/lib/auth/host";

const id = z.uuid();
const SIGNED_OUT = "You’ve been signed out. Sign in again to keep working.";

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
  revalidatePath(`/past-quizzes/${nightId}`);
  return {};
}

export async function deletePastQuiz(nightId: string): Promise<{ error?: string }> {
  const host = await getHost();
  if (!host) return { error: SIGNED_OUT };
  const { supabase } = host;
  // Its questions go with it (on delete cascade).
  const { error } = await supabase.from("nights").delete().eq("id", id.parse(nightId)).eq("status", "played");
  if (error) return { error: "The quiz couldn’t be deleted. Try again." };
  revalidatePath("/past-quizzes");
  redirect("/past-quizzes");
}
