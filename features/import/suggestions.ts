"use server";

import { z } from "zod";
import { type AiSource, askForJson } from "@/lib/ai/client";
import { fillAnswersPrompt } from "@/lib/ai/prompts";
import {
  type QuestionSpec,
  questionSpecSchema,
} from "@/lib/ai/questionSpec";
import { withAiAllowance } from "@/lib/ai/usage";
import { getHost } from "@/lib/auth/host";
import type { MissingAnswer } from "./importTypes";

const filledSchema = z.object({
  results: z.array(
    questionSpecSchema.extend({
      n: z.number().int(),
      confidence: z.enum(["high", "low"]),
    }),
  ),
});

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
