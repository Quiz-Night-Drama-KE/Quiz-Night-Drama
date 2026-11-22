"use server";

import { after } from "next/server";
import {
  checkFreshness,
  tagAllUntagged,
} from "@/features/question-bank/topicTagging";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { type AiSource, askForJson } from "@/lib/ai/client";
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
    // Tags this import and any older untagged questions, so topic counts are right when planning.
    const tagging = await tagAllUntagged(host);
    if (tagging.error)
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


const currentAnswerInputSchema = z.object({
  text: z.string().trim().min(1).max(500),
  answer: z.string().max(300),
  options: z.array(z.string().max(200)).max(8),
  playedOn: z.string().max(10),
});

const currentAnswerSchema = z.object({ answer: z.string(), is_confident: z.boolean(), source_url: z.string() });

/**
 * For a question whose answer has changed since it was played ("Who is the reigning Miss Universe?"):
 * what's the correct answer today? null when AI isn't confident, so it never guesses.
 */
export async function suggestCurrentAnswer(question: {
  text: string;
  answer: string;
  options: string[];
  playedOn: string;
}): Promise<{ error: string } | { answer: string | null; source?: AiSource }> {
  const parsed = currentAnswerInputSchema.safeParse(question);
  if (!parsed.success) return { error: "This question couldn’t be sent to AI." };
  const host = await getHost();
  if (!host) return { error: "You’ve been signed out. Log in again to import." };
  const { text, answer, options, playedOn } = parsed.data;
  const prompt = `A pub quiz question was asked on ${playedOn || "an earlier date"}, and its answer has probably changed since.
Today is ${new Date().toISOString().slice(0, 10)}.

Question: ${text}
Answer when it was asked: ${answer || "(unknown)"}${options.length ? `\nOptions it had: ${options.join(" | ")}` : ""}

Search the web for the correct answer as of today, and give it in the same style as the old answer (e.g. just the name). If it's still the same, repeat it.
source_url: the page that confirms it (prefer an official or encyclopedic source).
Set is_confident to false, with answer "", if the search doesn't confirm today's answer. Never guess.`;
  const result = await withAiAllowance(host, host.orgId, "check_answers", () => askForJson(currentAnswerSchema, prompt, "fast", { webSearch: true }));
  if ("error" in result) return { error: result.error };
  const current = result.data.answer.replaceAll(/\s+/g, " ").trim().slice(0, 200);
  if (!result.data.is_confident || !current) return { answer: null };
  // Prefer a page the search actually cited; fall back to the one AI named.
  const named = result.data.source_url.trim();
  const source = result.sources?.find((cited) => cited.url === named) ?? result.sources?.[0] ?? (/^https?:\/\//.test(named) ? { title: new URL(named).hostname, url: named } : undefined);
  return { answer: current, ...(source ? { source } : {}) };
}
