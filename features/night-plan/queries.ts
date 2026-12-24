import "server-only";

import { type Checkin, type CheckinTone, isCheckinTone, readCheckin } from "@/lib/live/checkins";
import { connection } from "next/server";
import { type AiCheck, readAiCheck } from "@/lib/ai/aiCheck";
import { readTimelessRewrite, type TimelessRewrite } from "@/lib/ai/freshness";
import { type NightReadiness, nightReadiness } from "@/lib/nights/readiness";
import { fromQuestionColumns } from "@/lib/questions/storage";
import type { Question } from "@/lib/questions/types";
import { createClient } from "@/lib/supabase/server";

export type PlannedQuestion = {
  id: string;
  roundId: string | null;
  status: "pending" | "approved";
  source: "import" | "ai" | "manual";
  question: Question;
  aiCheck: AiCheck | null;
  /**
   * Set when AI judged the question possibly out of date, read from its own columns so it
   * survives a later "Check with AI" (which replaces ai_check).
   */
  outOfDate?: { reason: string; rewrite: TimelessRewrite | null } | null;
};

export type PlannedRound = {
  id: string;
  number: number;
  topic: string;
  plannedCount: number;
  aiNotes: string;
  /** The host's own check-in after this round, or null for the built-in one. */
  checkin: Checkin | null;
  questions: PlannedQuestion[];
};

export type NightPlan = {
  id: string;
  orgId: string;
  title: string;
  venue: string;
  nightDate: string;
  /** How long teams get per question on this night. */
  questionSeconds: number;
  /** Double points on the last question. */
  finalBonus: boolean;
  /** The built-in check-ins between rounds, or none. */
  checkinTone: CheckinTone;
  status: string;
  rounds: PlannedRound[];
  pending: PlannedQuestion[];
  /** Rows whose stored content isn't a valid question. Shown so they aren't silently lost. */
  unreadableCount: number;
  readiness: NightReadiness;
};

/** A night with its rounds and questions, or null if it doesn't exist or isn't the host's (RLS). */
export async function getNightPlan(nightId: string): Promise<NightPlan | null> {
  await connection();
  const supabase = await createClient();
  const { data: night, error } = await supabase
    .from("nights")
    .select(
      "id, org_id, title, venue, night_date, status, question_seconds, final_bonus, checkin_tone, rounds!rounds_night_id_fkey(id, position, topic, planned_count, ai_notes, checkin), questions!questions_night_id_fkey(id, round_id, position, created_at, type, text, body, options, answer, status, source, ai_check, is_time_sensitive, freshness_reason, timeless_rewrite)",
    )
    .eq("id", nightId)
    .order("position", { referencedTable: "rounds" })
    .order("position", { referencedTable: "questions" })
    .order("created_at", { referencedTable: "questions" })
    .maybeSingle();
  if (error) throw new Error(`Couldn't load this quiz night: ${error.message}`);
  if (!night) return null;

  let unreadableCount = 0;
  const questions: PlannedQuestion[] = [];
  for (const row of night.questions) {
    const question = fromQuestionColumns(row);
    if (!question) {
      unreadableCount++;
      continue;
    }
    questions.push({
      id: row.id,
      roundId: row.round_id,
      status: row.status as PlannedQuestion["status"],
      source: row.source as PlannedQuestion["source"],
      question,
      aiCheck: readAiCheck(row.ai_check),
      outOfDate: row.is_time_sensitive
        ? { reason: row.freshness_reason ?? "The answer may have changed since this was written.", rewrite: readTimelessRewrite(row.timeless_rewrite) }
        : null,
    });
  }

  const rounds = night.rounds.map((round, index) => ({
    id: round.id,
    number: index + 1,
    topic: round.topic,
    plannedCount: round.planned_count,
    aiNotes: round.ai_notes,
    checkin: readCheckin(round.checkin),
    questions: questions.filter((question) => question.roundId === round.id),
  }));
  const pending = questions.filter((question) => question.status === "pending");

  return {
    id: night.id,
    orgId: night.org_id,
    title: night.title,
    // Only imported quizzes have no venue, and they aren't planned here.
    venue: night.venue ?? "",
    nightDate: night.night_date,
    questionSeconds: night.question_seconds,
    finalBonus: night.final_bonus,
    checkinTone: isCheckinTone(night.checkin_tone) ? night.checkin_tone : "playful",
    status: night.status,
    rounds,
    pending,
    unreadableCount,
    readiness: nightReadiness(
      rounds.map((round) => ({ plannedCount: round.plannedCount, questionCount: round.questions.length })),
      pending.length,
    ),
  };
}

