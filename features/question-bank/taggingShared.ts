import "server-only";

import {
  freshnessColumns,
  type Freshness,
  type QuestionForAi,
} from "@/lib/ai/freshness";
import type { Host } from "@/lib/auth/host";
import type { Json } from "@/lib/database.types";
import { describeAnswer, fromQuestionColumns } from "@/lib/questions/storage";

const COLUMNS =
  "id, type, text, body, options, answer, nights!questions_night_id_fkey(night_date)";

export { COLUMNS };

export type Row = {
  id: string;
  type: string;
  text: string;
  body: string | null;
  options: Json | null;
  answer: Json;
  nights: { night_date: string | null } | null;
};

/** A row as AI sees it: text, answer and the year it was asked. */
export function forAi(row: Row): QuestionForAi {
  const question = fromQuestionColumns(row);
  return {
    text: row.text,
    answer:
      question && question.type !== "info" ? describeAnswer(question) : "",
    year: row.nights?.night_date?.slice(0, 4) ?? null,
  };
}

/** Saves what AI said about each question's freshness: one update for all timeless ones, one per flagged one. */
export async function saveFreshness(
  host: Host,
  rows: Row[],
  results: Freshness[],
): Promise<number> {
  const checkedAt = new Date().toISOString();
  const timeless = rows
    .filter((_, index) => !results[index]?.isTimeSensitive)
    .map((row) => row.id);
  let flagged = 0;
  if (timeless.length) {
    await host.supabase
      .from("questions")
      .update(
        freshnessColumns(
          { isTimeSensitive: false, reason: null, rewrite: null },
          checkedAt,
        ),
      )
      .in("id", timeless);
  }
  for (const [index, row] of rows.entries()) {
    const result = results[index];
    if (!result?.isTimeSensitive) continue;
    const { error } = await host.supabase
      .from("questions")
      .update(freshnessColumns(result, checkedAt))
      .eq("id", row.id);
    if (!error) flagged++;
  }
  return flagged;
}
