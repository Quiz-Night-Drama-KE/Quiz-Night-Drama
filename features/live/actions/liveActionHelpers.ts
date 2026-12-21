import "server-only";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getHost } from "@/lib/auth/host";
import { markAnswer } from "@/lib/live/answers";
import { fromQuestionColumns, toQuestionColumns } from "@/lib/questions/storage";
import { maxPointsOf } from "@/lib/questions/music";

export { id, SIGNED_OUT, UNIQUE_VIOLATION } from "@/lib/actions/common";
export type { ActionResult } from "@/lib/actions/common";

export function refresh() {
  revalidatePath("/nights");
  revalidatePath("/live/game");
}

export type Host = NonNullable<Awaited<ReturnType<typeof getHost>>>;

export async function loadGame(host: Host, gameId: string) {
  const { data } = await host.supabase.from("games").select("id, night_id, phase, current_round, shown, marked_rounds, reveal_step, pin, revealed_at, question_seconds, extra_seconds, leaderboard_shown").eq("id", gameId).neq("phase", "closed").maybeSingle();
  return data;
}

/** Marks every answer in a round automatically. Returns an error message, or null. */
export async function markRound(host: Host, gameId: string, round: number): Promise<string | null> {
  const { data: slots } = await host.supabase.from("game_questions").select("question_id, points_multiplier").eq("game_id", gameId).eq("round_number", round);
  return markQuestions(host, gameId, slots ?? []);
}

/**
 * Marks every answer to these questions automatically, clearing any host change. Each question is
 * marked for the leaderboard when its timer expires or the host closes it early, and the round
 * again when it ends.
 * A question with double points (the final bonus) scores twice what it would.
 */
export async function markQuestions(host: Host, gameId: string, slots: { question_id: string; points_multiplier: number }[]): Promise<string | null> {
  const { supabase } = host;
  const ids = slots.map((slot) => slot.question_id);
  if (!ids.length) return null;
  const multiplierOf = new Map(slots.map((slot) => [slot.question_id, slot.points_multiplier]));
  const [{ data: rows }, answers] = await Promise.all([
    supabase.from("questions").select("id, type, text, body, options, answer").in("id", ids),
    selectAllPages((from, to) =>
      supabase.from("answers").select("team_id, question_id, payload").eq("game_id", gameId).in("question_id", ids).order("team_id").order("question_id").range(from, to),
    ),
  ]);
  if (answers === null) return "Some answers couldn’t be marked. Try again.";
  const questions = new Map((rows ?? []).map((row) => [row.id, fromQuestionColumns(row)]));
  const marks = [];
  for (const answer of answers) {
    const question = questions.get(answer.question_id);
    if (!question || question.type === "info") continue;
    const { correct, isCloseMatch, points } = markAnswer(answer.payload, question);
    const multiplier = multiplierOf.get(answer.question_id) ?? 1;
    marks.push({
      team_id: answer.team_id,
      question_id: answer.question_id,
      auto_correct: correct,
      // Only questions worth more than 1 need points; for the rest, right means 1.
      auto_points: maxPointsOf(question) * multiplier > 1 ? points * multiplier : null,
      is_close_match: isCloseMatch,
    });
  }
  if (!marks.length) return null;
  // One call saves every mark, and clears any host change.
  const { error } = await supabase.rpc("host_mark_answers", { target_game_id: gameId, marks });
  return error ? "Some answers couldn’t be marked. Try again." : null;
}

/** The most rows Supabase returns from one request. */
export const PAGE_SIZE = 1000;

/**
 * Reads every row of a query, a page at a time, since Supabase silently stops at 1000 rows.
 * The query must have a stable order. Returns null if any page fails.
 */
export async function selectAllPages<Row>(page: (from: number, to: number) => PromiseLike<{ data: Row[] | null; error: unknown }>): Promise<Row[] | null> {
  const rows: Row[] = [];
  for (let from = 0; ; from += PAGE_SIZE) {
    const { data, error } = await page(from, from + PAGE_SIZE - 1);
    if (error) return null;
    rows.push(...(data ?? []));
    if (!data || data.length < PAGE_SIZE) return rows;
  }
}

/** Adds a team's typed answer to the question's accepted answers. */
export async function acceptTypedAnswer(host: Host, teamId: string, questionId: string) {
  const { supabase } = host;
  const [{ data: answer }, { data: row }] = await Promise.all([
    supabase.from("answers").select("payload").eq("team_id", teamId).eq("question_id", questionId).maybeSingle(),
    supabase.from("questions").select("type, text, body, options, answer").eq("id", questionId).maybeSingle(),
  ]);
  const question = row ? fromQuestionColumns(row) : null;
  const typed = z.object({ value: z.string().trim().min(1).max(100) }).safeParse(answer?.payload);
  if (!question || question.type !== "typeanswer" || !typed.success) return;
  if (markAnswer(answer?.payload, question).correct) return;
  const updated = { ...question, alts: [...question.alts, typed.data.value] };
  await supabase
    .from("questions")
    .update({ answer: toQuestionColumns(updated).answer })
    .eq("id", questionId);
}
