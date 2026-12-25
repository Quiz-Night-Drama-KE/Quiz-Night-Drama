"use server";

import { after } from "next/server";
import {
  catchUpQuestions,
} from "@/features/question-bank/tagging/topicTagging";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { questionSchema } from "@/lib/questions/schema";
import { toQuestionColumns } from "@/lib/questions/storage";
import { findQuestionProblem } from "@/lib/questions/validate";
import { getHost } from "@/lib/auth/host";
import { selectAllPages } from "@/lib/supabase/selectAllPages";
import type { ImportInput } from "./importTypes";

/** Question texts already in the host's library, for spotting duplicates. RLS limits them to the host's own. */
export async function listLibraryQuestionTexts(): Promise<string[]> {
  const host = await getHost();
  if (!host) return [];
  const data = await selectAllPages((from, to) =>
    host.supabase.from("questions").select("text").eq("org_id", host.orgId).neq("type", "info").order("id").range(from, to),
  );
  return (data ?? []).map((row) => row.text);
}

const importSchema = z.object({
  title: z.string().trim().min(1, "Add a title for this quiz.").max(200),
  date: z.iso.date("Choose the date this quiz was played."),
  questions: z
    .array(
      z.object({
        question: questionSchema,
        stats: z
          .object({
            played: z.number().int().min(0),
            correct: z.number().int().min(0),
          })
          .refine((stats) => stats.correct <= stats.played)
          .optional(),
      }),
    )
    .min(1, "Approve at least one question to import.")
    .max(500, "Import up to 500 questions at a time."),
});


export async function importQuiz(
  input: ImportInput,
): Promise<{ error?: string }> {
  const parsed = importSchema.safeParse(input);
  if (!parsed.success)
    return {
      error:
        parsed.error.issues[0]?.message ??
        "Something in this import isn’t valid.",
    };
  const questions = parsed.data.questions as ImportInput["questions"];
  if (questions.some(({ question }) => findQuestionProblem(question))) {
    return {
      error: "A question is missing its answer. Fix it, then import again.",
    };
  }

  const host = await getHost();
  if (!host)
    return { error: "You’ve been signed out. Log in again to import." };

  // The quiz and its questions are created in one transaction by the database function.
  const { error } = await host.supabase.rpc("import_quiz", {
    quiz_org_id: host.orgId,
    quiz_title: parsed.data.title,
    played_on: parsed.data.date,
    quiz_questions: questions.map(({ question, stats }) => ({
      ...toQuestionColumns(question),
      times_played: stats?.played ?? 0,
      times_correct: stats?.correct ?? 0,
    })),
  });
  if (error) return { error: "The quiz couldn’t be imported. Try again." };
  // Sort the new questions into topics after responding, so the question bank can find them.
  // The same request flags out-of-date ones; then one backfill batch checks older questions.
  // Sorts this import and any older leftovers into topics, then checks them for out-of-date answers.
  after(() => catchUpQuestions(host));

  revalidatePath("/nights");
  revalidatePath("/questions");
  return {};
}
