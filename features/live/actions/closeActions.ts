"use server";

import { getHost } from "@/lib/auth/host";
import { isMarkedCorrect } from "@/lib/live/scoring";
import { todayInNairobi } from "@/lib/nights/dates";
import { id, loadGame, refresh, SIGNED_OUT, type ActionResult } from "./liveActionHelpers";
import { selectAllPages } from "@/lib/supabase/selectAllPages";

/**
 * Closes a finished night: records where each question was used (so it isn't
 * repeated at this venue), adds the results to each question's difficulty
 * statistics, and moves the night to Quizzes.
 */
export async function closeGame(gameId: string): Promise<ActionResult> {
  if (!id.safeParse(gameId).success) return { error: "That game isn’t running." };
  const host = await getHost();
  if (!host) return { error: SIGNED_OUT };
  const { supabase } = host;
  const game = await loadGame(host, gameId);
  if (!game || game.phase !== "final") return { error: "Finish the quiz before closing the night." };

  const [{ count: openDisputes }, { data: slots }, { data: teams }, answers, { data: night }] = await Promise.all([
    supabase.from("disputes").select("id", { count: "exact", head: true }).eq("game_id", gameId).eq("status", "open"),
    supabase.from("game_questions").select("question_id, org_id").eq("game_id", gameId),
    supabase.from("teams").select("id").eq("game_id", gameId),
    selectAllPages((from, to) => supabase.from("answers").select("team_id, question_id, auto_correct, override").eq("game_id", gameId).order("team_id").order("question_id").range(from, to)),
    supabase.from("nights").select("id, venue, night_date").eq("id", game.night_id).maybeSingle(),
  ]);
  if (openDisputes) return { error: "Settle every flagged mark before closing the night." };
  if (!night) return { error: "This game’s quiz night couldn’t be found." };
  if (!answers) return { error: "The night couldn’t be closed. Try again." };

  const venueKey = (night.venue ?? "").trim().toLowerCase();
  const usedOn = todayInNairobi();
  if (slots?.length && venueKey) {
    const { error } = await supabase.from("question_uses").upsert(
      slots.map((slot) => ({
        question_id: slot.question_id,
        night_id: night.id,
        org_id: slot.org_id,
        venue_key: venueKey,
        used_on: usedOn,
      })),
      { onConflict: "question_id,night_id", ignoreDuplicates: true },
    );
    if (error) return { error: "The night couldn’t be closed. Try again." };
  }

  // Difficulty comes from real results: every team that played counts, right or not.
  const teamCount = teams?.length ?? 0;
  const { data: stats } = slots?.length
    ? await supabase
        .from("questions")
        .select("id, type, times_played, times_correct")
        .in(
          "id",
          slots.map((slot) => slot.question_id),
        )
    : { data: [] };
  for (const question of stats ?? []) {
    if (question.type === "info" || !teamCount) continue;
    const correct = answers.filter(
      (answer) =>
        answer.question_id === question.id &&
        isMarkedCorrect({
          autoCorrect: answer.auto_correct,
          override: answer.override,
        }),
    ).length;
    await supabase
      .from("questions")
      .update({
        times_played: question.times_played + teamCount,
        times_correct: question.times_correct + correct,
      })
      .eq("id", question.id);
  }

  await supabase.from("nights").update({ status: "played" }).eq("id", night.id);
  const { error } = await supabase.from("games").update({ phase: "closed", closed_at: new Date().toISOString() }).eq("id", gameId);
  if (error) return { error: "The night couldn’t be closed. Try again." };
  refresh();
  return {};
}
