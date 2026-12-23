"use server";

import { getHost } from "@/lib/auth/host";
import { getRunningGame } from "../queries";
import { questionResults } from "../results/questionResults";
import { id, loadGame, markQuestions, refresh, SIGNED_OUT, type ActionResult } from "./liveActionHelpers";

/**
 * After time runs out, or when every team has answered and the host chooses to close early,
 * marks the question and shows its answer on the venue screen and each team's result on its phone.
 * (The column and action keep the name "leaderboard": standings themselves only show after each round.)
 */
export async function showLeaderboard(gameId: string): Promise<ActionResult> {
  if (!id.safeParse(gameId).success) return { error: "That game isn’t running." };
  const host = await getHost();
  if (!host) return { error: SIGNED_OUT };
  const game = await loadGame(host, gameId);
  if (!game || game.phase !== "question") return { error: "There’s no question to show the answer for." };
  const { data: slot } = await host.supabase
    .from("game_questions")
    .select("question_id, points_multiplier")
    .eq("game_id", gameId)
    .eq("round_number", game.current_round)
    .eq("position", game.shown - 1)
    .maybeSingle();
  if (!slot) return { error: "The current question couldn’t be found. Refresh and try again." };

  const endsAt = game.revealed_at
    ? new Date(game.revealed_at).getTime() + (game.question_seconds + (game.extra_seconds ?? 0)) * 1000
    : 0;
  const clockRunning = Boolean(game.revealed_at && Date.now() < endsAt);
  if (clockRunning) {
    const [{ data: teams, error: teamsError }, { data: answers, error: answersError }] = await Promise.all([
      host.supabase.from("teams").select("id").eq("game_id", gameId),
      host.supabase.from("answers").select("team_id").eq("game_id", gameId).eq("question_id", slot.question_id),
    ]);
    if (teamsError || answersError) return { error: "Answer status couldn’t be checked. Try again." };
    const answeredTeamIds = new Set((answers ?? []).map((answer) => answer.team_id));
    if (!teams?.length || teams.some((team) => !answeredTeamIds.has(team.id))) {
      return { error: "Wait for every team to answer, or let the timer run out." };
    }
  }

  const markError = await markQuestions(host, gameId, slot ? [slot] : []);
  if (markError) return { error: markError };
  // Each team's result, for its phone: right or wrong, the points, the answer, and where it now stands.
  const running = slot ? await getRunningGame() : null;
  const question_results = running && slot ? questionResults(running, slot.question_id) : {};

  if (clockRunning) {
    const { data: closed, error } = await host.supabase.rpc("host_show_leaderboard_early", {
      target_game_id: gameId,
      target_question_id: slot.question_id,
      target_shown: game.shown,
      target_results: question_results,
    });
    if (error) return { error: "The answer couldn’t be shown. Try again." };
    if (closed) {
      refresh();
      return {};
    }
    if (Date.now() < endsAt) return { error: "Every team must answer before you can close early. Refresh and try again." };
  }

  const { error } = await host.supabase.from("games").update({ leaderboard_shown: true, question_results }).eq("id", gameId).eq("shown", game.shown);
  if (error) return { error: "The answer couldn’t be shown. Try again." };
  refresh();
  return {};
}

/**
 * After a round, once the host has checked the marks: swaps the check-in on the venue screen for the
 * round's results. The host chooses the moment, so the scores land as a surprise.
 */
export async function showRoundResults(gameId: string): Promise<ActionResult> {
  if (!id.safeParse(gameId).success) return { error: "That game isn’t running." };
  const host = await getHost();
  if (!host) return { error: SIGNED_OUT };
  const game = await loadGame(host, gameId);
  if (!game || game.phase !== "marking") return { error: "There’s no marked round to reveal." };
  if (game.leaderboard_shown) return {};
  const { error } = await host.supabase.from("games").update({ leaderboard_shown: true }).eq("id", gameId).eq("phase", "marking").eq("current_round", game.current_round);
  if (error) return { error: "The results couldn’t be shown. Try again." };
  refresh();
  return {};
}

/** Most extra time a host can give one question, in steps of 15 seconds. */
const MAX_EXTRA_SECONDS = 120;

/** +15s for the open question, when the room asks for more time. Not once its answer is shown. */
export async function addTime(gameId: string): Promise<ActionResult> {
  if (!id.safeParse(gameId).success) return { error: "That game isn’t running." };
  const host = await getHost();
  if (!host) return { error: SIGNED_OUT };
  const game = await loadGame(host, gameId);
  if (!game || game.phase !== "question" || game.leaderboard_shown) return { error: "There’s no open question to give more time." };
  if (game.extra_seconds + 15 > MAX_EXTRA_SECONDS) return { error: "That’s the most extra time for one question." };
  const { error } = await host.supabase
    .from("games")
    .update({ extra_seconds: game.extra_seconds + 15 })
    .eq("id", gameId)
    .eq("shown", game.shown)
    .eq("extra_seconds", game.extra_seconds);
  if (error) return { error: "Time couldn’t be added. Try again." };
  refresh();
  return {};
}
