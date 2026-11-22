"use server";

import { after } from "next/server";
import {
  checkFreshness,
  tagUntagged,
} from "@/features/question-bank/topicTagging";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { askForJson } from "@/lib/ai/client";
import { freshnessByIndex, freshnessPrompt, freshnessSchema, type TimelessRewrite } from "@/lib/ai/freshness";
import { fillAnswersPrompt } from "@/lib/ai/prompts";
import { type QuestionSpec, questionSpecSchema } from "@/lib/ai/questionSpec";
import { withAiAllowance } from "@/lib/ai/usage";
import { questionSchema } from "@/lib/questions/schema";
import { toQuestionColumns } from "@/lib/questions/storage";
import type { Question } from "@/lib/questions/types";
import { findQuestionProblem } from "@/lib/questions/validate";
import { getHost } from "@/lib/auth/host";

/** Question texts already in the host's library, for spotting duplicates. RLS limits them to the host's own. */
export async function listLibraryQuestionTexts(): Promise<string[]> {
  const host = await getHost();
  if (!host) return [];
  const { data } = await host.supabase
    .from("questions")
    .select("text")
    .eq("org_id", host.orgId)
    .neq("type", "info")
    .limit(5000);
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

export type ImportInput = {
  title: string;
  date: string;
  questions: {
    question: Question;
    stats?: { played: number; correct: number };
  }[];
};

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
  after(async () => {
    const tagging = await tagUntagged(host);
    if ("error" in tagging)
      return console.error("Couldn't tag imported questions", tagging.error);
    const checking = await checkFreshness(host);
    if ("error" in checking)
      console.error(
        "Couldn't check older questions for staleness",
        checking.error,
      );
  });

  revalidatePath("/past-quizzes");
  revalidatePath("/plan");
  return {};
}

const filledSchema = z.object({
  results: z.array(
    questionSpecSchema.extend({
      n: z.number().int(),
      confidence: z.enum(["high", "low"]),
    }),
  ),
});

export type MissingAnswer = {
  type: QuestionSpec["type"];
  text: string;
  options?: string[];
};

/**
 * Suggests answers for imported questions that have none, so "Approve all remaining"
 * can fill them in. The host sees which answers came from AI before importing.
 */
export async function suggestMissingAnswers(
  questions: MissingAnswer[],
): Promise<{ error?: string; answers?: (QuestionSpec | null)[] }> {
  const parsed = z
    .array(
      z.object({
        type: questionSpecSchema.shape.type,
        text: z.string().min(1).max(500),
        options: z.array(z.string().max(200)).max(4).optional(),
      }),
    )
    .min(1)
    .max(30)
    .safeParse(questions);
  if (!parsed.success)
    return { error: "AI can fill up to 30 answers at a time." };
  const host = await getHost();
  if (!host)
    return { error: "You’ve been signed out. Log in again to import." };

  const numbered = parsed.data.map((question, index) => ({
    n: index + 1,
    ...question,
  }));
  const result = await withAiAllowance(host, host.orgId, "check_answers", () =>
    askForJson(filledSchema, fillAnswersPrompt(numbered, new Date()), "fast"),
  );
  if ("error" in result) return { error: result.error };
  return {
    answers: parsed.data.map((question, index) => {
      const found = result.data.results.find((entry) => entry.n === index + 1);
      return found
        ? {
            ...found,
            type: question.type,
            question: question.text,
            options: question.options ?? found.options,
          }
        : null;
    }),
  };
}


const rewriteInputSchema = z.object({
  text: z.string().trim().min(1).max(500),
  answer: z.string().max(300),
  options: z.array(z.string().max(200)).max(8),
});

/**
 * Rewords one out-of-date question so it can't go stale, pinned to the year it was played
 * (e.g. "Who won Miss Universe 2019?"). rewrite is null when AI isn't confident of a correct wording.
 */
export async function suggestTimelessRewrite(
  question: { text: string; answer: string; options: string[]; year?: string | null },
): Promise<{ error: string } | { rewrite: TimelessRewrite | null }> {
  const parsed = rewriteInputSchema.safeParse(question);
  if (!parsed.success) return { error: "This question couldn’t be sent to AI." };
  const host = await getHost();
  if (!host) return { error: "You’ve been signed out. Log in again to import." };
  const year = question.year && /^\d{4}$/.test(question.year) ? question.year : null;
  const answer = parsed.data.options.length ? `${parsed.data.answer} (options: ${parsed.data.options.join(" | ")})` : parsed.data.answer;
  const result = await withAiAllowance(host, host.orgId, "tag_topics", () =>
    askForJson(freshnessSchema, freshnessPrompt([{ text: parsed.data.text, answer, year }], new Date()), "fast"),
  );
  if ("error" in result) return { error: result.error };
  return { rewrite: freshnessByIndex(1, result.data.dated)[0]?.rewrite ?? null };
}
