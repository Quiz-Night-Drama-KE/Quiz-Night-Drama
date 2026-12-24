import "server-only";

import { readTimelessRewrite } from "@/lib/ai/freshness";
import type { Host } from "@/lib/auth/host";
import type { Json } from "@/lib/database.types";
import { measuredDifficulty } from "@/lib/questions/difficulty";
import { describeAnswer, fromQuestionColumns } from "@/lib/questions/storage";
import type { QuestionType } from "@/lib/questions/types";
import type { LibraryItem } from "../types";

export type Row = {
  id: string;
  night_id: string | null;
  type: string;
  text: string;
  body: string | null;
  options: Json | null;
  answer: Json;
  topic: string | null;
  times_played: number;
  times_correct: number;
  is_time_sensitive: boolean | null;
  freshness_reason: string | null;
  timeless_rewrite: Json | null;
  archived_at: string | null;
  type_changed_at: string | null;
  nights: { title: string; night_date: string | null; venue: string | null; status: string; imported: boolean } | null;
};

/** When and where each of these questions was last asked. */
export async function lastUses(host: Host, ids: string[]): Promise<Map<string, { on: string; venue: string | null }>> {
  const last = new Map<string, { on: string; venue: string | null }>();
  if (!ids.length) return last;
  const { data } = await host.supabase
    .from("question_uses")
    .select("question_id, used_on, nights!question_uses_night_id_fkey(venue)")
    .in("question_id", ids);
  for (const use of (data ?? []) as unknown as { question_id: string; used_on: string; nights: { venue: string | null } | null }[]) {
    if ((last.get(use.question_id)?.on ?? "") < use.used_on) last.set(use.question_id, { on: use.used_on, venue: use.nights?.venue ?? null });
  }
  return last;
}

export function toItem(row: Row, last: Awaited<ReturnType<typeof lastUses>>): LibraryItem[] {
  const question = fromQuestionColumns(row);
  if (!question || question.type === "info") return [];
  const use = last.get(row.id);
  return [
    {
      id: row.id,
      nightId: row.night_id,
      text: row.text,
      type: row.type as QuestionType,
      answer: describeAnswer(question),
      topic: row.topic,
      fromTitle: row.nights?.title ?? "",
      fromDate: row.nights?.night_date ?? null,
      fromVenue: row.nights?.venue ?? null,
      difficulty: measuredDifficulty(row.times_played, row.times_correct)?.level ?? null,
      lastUsedOn: use?.on ?? row.nights?.night_date ?? null,
      lastUsedVenue: use ? use.venue : (row.nights?.venue ?? null),
      outOfDate: row.is_time_sensitive ? (row.freshness_reason ?? "The answer may have changed since this was written.") : null,
      archivedAt: row.archived_at,
      typeChangedAt: row.type_changed_at,
      canDelete: !row.nights || (row.nights.status !== "played" && !row.nights.imported),
      question,
      timesPlayed: row.times_played,
      percentCorrect: row.times_played ? Math.round((row.times_correct / row.times_played) * 100) : null,
      rewrite: row.is_time_sensitive ? readTimelessRewrite(row.timeless_rewrite) : null,
    },
  ];
}
