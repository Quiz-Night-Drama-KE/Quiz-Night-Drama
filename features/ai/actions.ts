"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { type AiCheck, readAiCheck } from "@/lib/ai/aiCheck";
import { askForJson } from "@/lib/ai/client";
import { withAiAllowance } from "@/lib/ai/usage";
import { questionsUsedAtVenue } from "@/features/night-plan/venueHistory";
import { commonReasons, feedbackSection, type Rejection, type RejectionReason } from "@/lib/ai/rejections";
import { findDuplicate } from "@/lib/import/similarity";
import { describeEditorDraft } from "@/lib/ai/editorSuggestion";
import { checkPrompt, type FieldTask, fieldPrompt, generatePrompt, PROMPT_VERSION } from "@/lib/ai/prompts";
import { AI_QUESTION_TYPES, type QuestionSpec, questionFromSpec, questionSpecSchema } from "@/lib/ai/questionSpec";
import type { QuestionDraft } from "@/lib/questions/draft";
import { normalizeAnswer, parseNumber } from "@/lib/questions/normalize";
import { fromQuestionColumns, toQuestionColumns } from "@/lib/questions/storage";
import type { Question } from "@/lib/questions/types";
import { getHost as signedInHost, type Host } from "@/lib/auth/host";

const id = z.uuid();
const SIGNED_OUT = "You’ve been signed out. Sign in again to keep working.";
/** How many recent questions the model is told to avoid repeating. */
const AVOID_LIMIT = 150;


/** Question texts to avoid: this night's, then the organization's most recent. */
async function textsToAvoid(supabase: Host["supabase"], nightId: string, orgId: string): Promise<string[]> {
  const [{ data: night }, { data: recent }] = await Promise.all([
    supabase.from("questions").select("text").eq("night_id", nightId),
    supabase.from("questions").select("text").eq("org_id", orgId).neq("type", "info").order("created_at", { ascending: false }).limit(AVOID_LIMIT),
  ]);
  return [...new Set([...(night ?? []), ...(recent ?? [])].map((row) => row.text))].slice(0, AVOID_LIMIT);
}

// ---------- fill a round ----------

/** What this organization has rejected before: recent rejections for the topic, and its most common reasons. */
async function hostFeedback(supabase: Host["supabase"], orgId: string, topic: string): Promise<string> {
  const [{ data: forTopic }, { data: recent }] = await Promise.all([
    supabase.from("rejections").select("question_text, answer, reasons, note").eq("org_id", orgId).ilike("topic", topic.replace(/[%_\\]/g, "\\$&")).order("created_at", { ascending: false }).limit(15),
    supabase.from("rejections").select("reasons").eq("org_id", orgId).order("created_at", { ascending: false }).limit(200),
  ]);
  const topicRejections: Rejection[] = (forTopic ?? []).map((row) => ({
    question: row.question_text,
    answer: row.answer,
    reasons: row.reasons as RejectionReason[],
    note: row.note,
  }));
  return feedbackSection(topicRejections, commonReasons(recent ?? []));
}

const generatedSchema = z.object({
  questions: z.array(questionSpecSchema.extend({ confidence: z.enum(["high", "low"]), check: z.string() })),
});

/** Writes the questions a round still needs. They arrive as pending, for the host to review. */
export async function fillRoundWithAi(nightId: string, roundId: string): Promise<{ error?: string; added?: number }> {
  if (!id.safeParse(nightId).success || !id.safeParse(roundId).success) return { error: "That round couldn’t be found." };
  const host = await signedInHost();
  if (!host) return { error: SIGNED_OUT };
  const { supabase } = host;

  const { data: round } = await supabase.from("rounds").select("org_id, topic, planned_count, ai_notes").eq("id", roundId).eq("night_id", nightId).maybeSingle();
  if (!round) return { error: "That round couldn’t be found." };
  const { count } = await supabase.from("questions").select("id", { count: "exact", head: true }).eq("round_id", roundId);
  const have = count ?? 0;
  const needed = round.planned_count - have;
  if (needed < 1) return { error: "This round already has all its questions." };

  const [existing, usedAtVenue, feedback] = await Promise.all([
    textsToAvoid(supabase, nightId, round.org_id),
    questionsUsedAtVenue(supabase, nightId),
    hostFeedback(supabase, round.org_id, round.topic),
  ]);
  const venueTexts = usedAtVenue.map((used) => used.text);
  const result = await withAiAllowance(host, round.org_id, "fill_round", () =>
    askForJson(
      generatedSchema,
      generatePrompt({ topic: round.topic, count: needed, type: "mixed", notes: round.ai_notes, existing, usedAtVenue: venueTexts.slice(0, 200), feedback, today: new Date() }),
    ),
  );
  if ("error" in result) return { error: result.error };

  const written = result.data.questions.flatMap((spec) => {
    const question = questionFromSpec(spec);
    // Never put a question back in front of a venue's regulars, even if AI rephrased it.
    if (!question || findDuplicate(question.text, venueTexts)) return [];
    return [{ question, spec }];
  });
  if (!written.length) return { error: "AI didn’t write any usable questions. Try again." };

  const rows = written.slice(0, needed).map(({ question, spec }, index) => {
    const flagged = spec.confidence === "low" || spec.check.trim();
    const aiCheck: AiCheck | null = flagged
      ? { verdict: "unsure", note: spec.check.trim() || "AI wasn’t fully confident about this one.", suggest: "", by: "writer", promptVersion: PROMPT_VERSION }
      : null;
    return {
      ...toQuestionColumns(question),
      org_id: round.org_id,
      owner_id: host.userId,
      night_id: nightId,
      round_id: roundId,
      position: have + index,
      status: "pending",
      source: "ai",
      ai_check: aiCheck,
    };
  });
  const { error } = await supabase.from("questions").insert(rows);
  if (error) return { error: "The new questions couldn’t be saved. Try again." };

  revalidatePath(`/library/${nightId}`);
  revalidatePath("/library");
  return { added: rows.length };
}

// ---------- help in the question editor ----------

const MAX_FIELD_LENGTH = 300;

/** Shortens every string in a value, so a draft can't send an unbounded prompt. */
function capStrings(value: unknown): unknown {
  if (typeof value === "string") return value.slice(0, MAX_FIELD_LENGTH);
  if (Array.isArray(value)) return value.slice(0, 10).map(capStrings);
  if (value && typeof value === "object") return Object.fromEntries(Object.entries(value).map(([key, item]) => [key, capStrings(item)]));
  return value;
}

const FIELD_TASKS = ["question", "correct", "wrong", "options", "alternatives", "items", "all"] as const;

export type EditorHelpInput = { nightId: string; roundId: string; task: FieldTask; draft: QuestionDraft };

/** Suggests one part of a question, or all empty parts. The editor merges it in; nothing is saved here. */
export async function suggestForEditor(input: EditorHelpInput): Promise<{ error?: string; spec?: QuestionSpec }> {
  const parsed = z
    .object({ nightId: id, roundId: id, task: z.enum(FIELD_TASKS), type: z.enum(AI_QUESTION_TYPES) })
    .safeParse({ nightId: input.nightId, roundId: input.roundId, task: input.task, type: input.draft?.type });
  if (!parsed.success) return { error: "AI can’t help with this kind of question." };
  const host = await signedInHost();
  if (!host) return { error: SIGNED_OUT };

  const { data: round } = await host.supabase.from("rounds").select("org_id, topic, ai_notes").eq("id", parsed.data.roundId).eq("night_id", parsed.data.nightId).maybeSingle();
  if (!round) return { error: "That round couldn’t be found." };

  // Cap what the browser sends, so a huge draft can't run up the bill.
  const draft = capStrings(describeEditorDraft(input.draft)) as Record<string, unknown>;
  const existing = await textsToAvoid(host.supabase, parsed.data.nightId, round.org_id);
  const prompt = fieldPrompt({
    topic: round.topic,
    notes: round.ai_notes,
    type: parsed.data.type,
    task: parsed.data.task,
    draft,
    existing,
    today: new Date(),
  });
  const result = await withAiAllowance(host, round.org_id, "editor_help", () => askForJson(questionSpecSchema, prompt));
  if ("error" in result) return { error: result.error };
  return { spec: { ...result.data, type: parsed.data.type } };
}

// ---------- check answers ----------

const checkedSchema = z.object({
  results: z.array(z.object({ n: z.number().int(), verdict: z.enum(["ok", "unsure", "wrong"]), note: z.string(), suggested_answer: z.string() })),
});

/** A suggested answer that fits the question: an existing option for Button, a number for Range. */
function usableSuggestion(question: Question, suggestion: string): string {
  const value = suggestion.trim();
  if (!value) return "";
  if (question.type === "button") return question.options.find((option) => normalizeAnswer(option) === normalizeAnswer(value)) ?? "";
  if (question.type === "range") return parseNumber(value) === null ? "" : String(parseNumber(value));
  if (question.type === "typeanswer") return value;
  return "";
}

const CHECK_BATCH = 10;

/** Fact-checks answers and stores AI's verdict on each question. */
export async function checkAnswersWithAi(nightId: string, questionIds: string[]): Promise<{ error?: string; checked?: number }> {
  const ids = z.array(id).min(1).max(30).safeParse(questionIds);
  if (!id.safeParse(nightId).success || !ids.success) return { error: "Choose up to 30 questions to check." };
  const host = await signedInHost();
  if (!host) return { error: SIGNED_OUT };

  const { data: rows } = await host.supabase.from("questions").select("id, org_id, type, text, body, options, answer").eq("night_id", nightId).in("id", ids.data);
  const orgId = rows?.[0]?.org_id;
  const questions = (rows ?? []).flatMap((row) => {
    const question = fromQuestionColumns(row);
    return question && question.type !== "info" ? [{ id: row.id, question }] : [];
  });
  if (!questions.length || !orgId) return { error: "There’s nothing to check." };

  let checked = 0;
  for (let start = 0; start < questions.length; start += CHECK_BATCH) {
    const batch = questions.slice(start, start + CHECK_BATCH);
    const result = await withAiAllowance(host, orgId, "check_answers", () =>
      askForJson(checkedSchema, checkPrompt(batch.map((item) => item.question), new Date())),
    );
    if ("error" in result) return checked ? { checked, error: `Checked ${checked}. ${result.error}` } : { error: result.error };

    for (const [index, item] of batch.entries()) {
      const verdict = result.data.results.find((entry) => entry.n === index + 1);
      const aiCheck: AiCheck = verdict
        ? { verdict: verdict.verdict, note: verdict.note.trim(), suggest: verdict.verdict === "wrong" ? usableSuggestion(item.question, verdict.suggested_answer) : "", by: "checker", promptVersion: PROMPT_VERSION }
        : { verdict: "unsure", note: "AI didn’t give a verdict on this one.", suggest: "", by: "checker", promptVersion: PROMPT_VERSION };
      const { error } = await host.supabase.from("questions").update({ ai_check: aiCheck }).eq("id", item.id);
      if (!error) checked++;
    }
  }
  revalidatePath(`/library/${nightId}`);
  return { checked };
}

/** Replaces a question's answer with the one AI suggested. Range keeps the width of its accepted range. */
export async function applyAiSuggestion(nightId: string, questionId: string): Promise<{ error?: string }> {
  if (!id.safeParse(nightId).success || !id.safeParse(questionId).success) return { error: "That question couldn’t be found." };
  const host = await signedInHost();
  if (!host) return { error: SIGNED_OUT };

  const { data: row } = await host.supabase.from("questions").select("type, text, body, options, answer, ai_check").eq("id", questionId).eq("night_id", nightId).maybeSingle();
  const question = row ? fromQuestionColumns(row) : null;
  const aiCheck = row ? readAiCheck(row.ai_check) : null;
  if (!question || !aiCheck?.suggest) return { error: "There’s no suggested answer to use." };

  let updated: Question = question;
  if (question.type === "button" && question.options.includes(aiCheck.suggest)) updated = { ...question, answer: aiCheck.suggest };
  else if (question.type === "typeanswer") updated = { ...question, answer: aiCheck.suggest };
  else if (question.type === "range") {
    const value = Number(aiCheck.suggest);
    const halfWidth = (question.max - question.min) / 2;
    updated = { ...question, value, min: value - halfWidth, max: value + halfWidth };
  } else return { error: "This suggestion can’t be applied automatically. Edit the question instead." };

  const { error } = await host.supabase
    .from("questions")
    .update({ answer: toQuestionColumns(updated).answer, ai_check: { ...aiCheck, applied: true } })
    .eq("id", questionId);
  if (error) return { error: "The answer couldn’t be saved. Try again." };
  revalidatePath(`/library/${nightId}`);
  return {};
}
