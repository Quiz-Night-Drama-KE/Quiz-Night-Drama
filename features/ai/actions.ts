"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { writerCheck } from "@/lib/ai/checkVerdict";
import { askForJson } from "@/lib/ai/client";
import { describeEditorDraft } from "@/lib/ai/editorSuggestion";
import { type FieldTask, fieldPrompt, generatePrompt } from "@/lib/ai/prompts";
import { AI_QUESTION_TYPES, type QuestionSpec, questionFromSpec, questionSpecSchema } from "@/lib/ai/questionSpec";
import { withAiAllowance } from "@/lib/ai/usage";
import { getHost as signedInHost } from "@/lib/auth/host";
import { questionsUsedAtVenue } from "@/features/night-plan/venueHistory";
import { findDuplicate } from "@/lib/import/similarity";
import type { QuestionDraft } from "@/lib/questions/draft";
import { toQuestionColumns } from "@/lib/questions/storage";
import { capStrings, hostFeedback, id, SIGNED_OUT, textsToAvoid } from "./aiHelpers";

// ---------- fill a round ----------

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
      generatePrompt({
        topic: round.topic,
        count: needed,
        type: "mixed",
        notes: round.ai_notes,
        existing,
        usedAtVenue: venueTexts.slice(0, 200),
        feedback,
        today: new Date(),
      }),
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

  const rows = written.slice(0, needed).map(({ question, spec }, index) => ({
    ...toQuestionColumns(question),
    org_id: round.org_id,
    owner_id: host.userId,
    night_id: nightId,
    round_id: roundId,
    topic: round.topic.trim().slice(0, 80),
    position: have + index,
    status: "pending",
    source: "ai",
    ai_check: writerCheck(spec),
  }));
  const { error } = await supabase.from("questions").insert(rows);
  if (error) return { error: "The new questions couldn’t be saved. Try again." };

  revalidatePath(`/library/${nightId}`);
  revalidatePath("/library");
  return { added: rows.length };
}

// ---------- help in the question editor ----------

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

  const { data: round } = await host.supabase
    .from("rounds")
    .select("org_id, topic, ai_notes")
    .eq("id", parsed.data.roundId)
    .eq("night_id", parsed.data.nightId)
    .maybeSingle();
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
  const result = await withAiAllowance(host, round.org_id, "editor_help", () => askForJson(questionSpecSchema, prompt, "fast"));
  if ("error" in result) return { error: result.error };
  return { spec: { ...result.data, type: parsed.data.type } };
}
