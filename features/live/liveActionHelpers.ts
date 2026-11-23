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
  revalidatePath("/plan");
  revalidatePath("/live/game");
  revalidatePath("/plan");
  revalidatePath("/past-quizzes");
}

export type Host = NonNullable<Awaited<ReturnType<typeof getHost>>>;

export async function loadGame(host: Host, gameId: string) {
  const { data } = await host.supabase.from("games").select("id, night_id, phase, current_round, shown, marked_rounds, reveal_step, pin, revealed_at, question_seconds").eq("id", gameId).neq("phase", "closed").maybeSingle();
  return data;
}

/** Marks every answer in a round automatically. Returns an error message, or null. */
export async function markRound(host: Host, gameId: string, round: number): Promise<string | null> {
  const { supabase } = host;
  const { data: slots } = await supabase.from("game_questions").select("question_id").eq("game_id", gameId).eq("round_number", round);
  const ids = (slots ?? []).map((slot) => slot.question_id);
  if (!ids.length) return null;
  const [{ data: rows }, { data: answers }] = await Promise.all([
    supabase.from("questions").select("id, type, text, body, options, answer").in("id", ids),
    supabase.from("answers").select("team_id, question_id, payload").eq("game_id", gameId).in("question_id", ids),
  ]);
  const questions = new Map((rows ?? []).map((row) => [row.id, fromQuestionColumns(row)]));
  for (const answer of answers ?? []) {
    const question = questions.get(answer.question_id);
    if (!question || question.type === "info") continue;
    const { correct, isCloseMatch, points } = markAnswer(answer.payload, question);
    const { error } = await supabase
      .from("answers")
      .update({
        auto_correct: correct,
        // Only questions worth more than 1 need points; for the rest, right means 1.
        auto_points: maxPointsOf(question) > 1 ? points : null,
        is_close_match: isCloseMatch,
        override: null,
        override_points: null,
      })
      .eq("game_id", gameId)
      .eq("team_id", answer.team_id)
      .eq("question_id", answer.question_id);
    if (error) return "Some answers couldn’t be marked. Try again.";
  }
  return null;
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
