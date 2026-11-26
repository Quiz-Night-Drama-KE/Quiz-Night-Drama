"use server";

import { getHost } from "@/lib/auth/host";
import { advanceGame, type GamePhase, type HostStep, revealError, type RevealStep } from "@/lib/live/state";
import { getRunningGame } from "./queries";
import { questionResults } from "./questionResults";
import { id, loadGame, markQuestions, markRound, refresh, SIGNED_OUT, type ActionResult } from "./liveActionHelpers";

const STEPS = ["startRound", "revealNext", "endRound", "nextRound", "finish"] as const;

/** Moves the game one step on. Ending a round marks every answer in it automatically. */
export async function advance(gameId: string, step: HostStep): Promise<ActionResult> {
  if (!id.safeParse(gameId).success || !STEPS.includes(step)) return { error: "That game isn’t running." };
  const host = await getHost();
  if (!host) return { error: SIGNED_OUT };
  const { supabase } = host;
  const game = await loadGame(host, gameId);
  if (!game) return { error: "That game isn’t running." };

  const { data: slots } = await supabase.from("game_questions").select("question_id, round_number, position").eq("game_id", gameId);
  const roundSizes: number[] = [];
  for (const slot of slots ?? []) roundSizes[slot.round_number] = (roundSizes[slot.round_number] ?? 0) + 1;

  // A leaderboard closes the question early only after every team has answered.
  if ((step === "revealNext" || step === "endRound") && game.phase === "question" && !game.leaderboard_shown && game.revealed_at) {
    const endsAt = new Date(game.revealed_at).getTime() + (game.question_seconds + (game.extra_seconds ?? 0)) * 1000;
    const current = slots?.find((slot) => slot.round_number === game.current_round && slot.position === game.shown - 1);
    if (current && Date.now() < endsAt) {
      const { data: question } = await supabase.from("questions").select("type").eq("id", current.question_id).maybeSingle();
      // Info slides have no clock.
      if (question?.type !== "info") return { error: "Wait for the clock to run out first." };
    }
  }

  const result = advanceGame(
    {
      phase: game.phase as GamePhase,
      currentRound: game.current_round,
      shown: game.shown,
      markedRounds: game.marked_rounds,
    },
    step,
    Array.from(roundSizes, (size) => size ?? 0),
  );
  if ("error" in result) return { error: result.error };

  if (step === "endRound") {
    // Questions the host didn't reveal weren't asked: drop them so they never show or count.
    await supabase.from("game_questions").delete().eq("game_id", gameId).eq("round_number", game.current_round).gte("position", game.shown);
    const markError = await markRound(host, gameId, game.current_round);
    if (markError) return { error: markError };
  }

  const { state } = result;
  const { error } = await supabase
    .from("games")
    .update({
      phase: state.phase,
      current_round: state.currentRound,
      shown: state.shown,
      marked_rounds: state.markedRounds,
      // A new question (or the end of the round) takes the leaderboard off the screen and any extra time away.
      leaderboard_shown: false,
      extra_seconds: 0,
      // A new question on screen starts its clock.
      ...(state.phase === "question" && (state.shown !== game.shown || state.currentRound !== game.current_round) ? { revealed_at: new Date().toISOString() } : {}),
    })
    .eq("id", gameId)
    // Only move on from the state this step was checked against, so double-clicks can't skip ahead.
    .eq("phase", game.phase)
    .eq("shown", game.shown)
    .eq("current_round", game.current_round);
  if (error) return { error: "The game couldn’t move on. Try again." };
  refresh();
  return {};
}

/**
 * During the break: shows one podium place on the venue screen, 3 (2nd runner-up), then 2,
 * then 1 (the winner). Skipping the reveal shows nothing.
 */
export async function revealPlace(gameId: string, place: number): Promise<ActionResult> {
  if (!id.safeParse(gameId).success) return { error: "That game isn’t running." };
  const host = await getHost();
  if (!host) return { error: SIGNED_OUT };
  const { supabase } = host;
  const game = await loadGame(host, gameId);
  if (!game) return { error: "That game isn’t running." };
  const { count: openDisputes } = await supabase.from("disputes").select("id", { count: "exact", head: true }).eq("game_id", gameId).eq("status", "open");
  const current = (game.reveal_step ?? null) as RevealStep;
  const refusal = revealError(game.phase as GamePhase, current, place, openDisputes ?? 0);
  if (refusal) return { error: refusal };
  const update = supabase.from("games").update({ reveal_step: place }).eq("id", gameId).eq("phase", "final");
  // Only from the step this was checked against, so a double-click can't skip a place.
  const { error } = await (current === null ? update.is("reveal_step", null) : update.eq("reveal_step", current));
  if (error) return { error: "That place couldn’t be revealed. Try again." };
  refresh();
  return {};
}

/** Ends a game without saving results: the night goes back to the Library as a draft. */
export async function abandonGame(gameId: string): Promise<ActionResult> {
  if (!id.safeParse(gameId).success) return { error: "That game isn’t running." };
  const host = await getHost();
  if (!host) return { error: SIGNED_OUT };
  const game = await loadGame(host, gameId);
  if (!game) return { error: "That game isn’t running." };
  const { error } = await host.supabase.from("games").update({ phase: "closed", closed_at: new Date().toISOString() }).eq("id", gameId);
  if (error) return { error: "The game couldn’t be ended. Try again." };
  await host.supabase.from("nights").update({ status: "draft" }).eq("id", game.night_id);
  refresh();
  return {};
}

/**
 * After time runs out, or when every team has answered and the host chooses to close early,
 * marks the question and puts the leaderboard on the venue screen.
 */
export async function showLeaderboard(gameId: string): Promise<ActionResult> {
  if (!id.safeParse(gameId).success) return { error: "That game isn’t running." };
  const host = await getHost();
  if (!host) return { error: SIGNED_OUT };
  const game = await loadGame(host, gameId);
  if (!game || game.phase !== "question") return { error: "There’s no question to show the leaderboard for." };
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
    if (error) return { error: "The leaderboard couldn’t be shown. Try again." };
    if (closed) {
      refresh();
      return {};
    }
    if (Date.now() < endsAt) return { error: "Every team must answer before you can close early. Refresh and try again." };
  }

  const { error } = await host.supabase.from("games").update({ leaderboard_shown: true, question_results }).eq("id", gameId).eq("shown", game.shown);
  if (error) return { error: "The leaderboard couldn’t be shown. Try again." };
  refresh();
  return {};
}

/** Most extra time a host can give one question, in steps of 15 seconds. */
const MAX_EXTRA_SECONDS = 120;

/** +15s for the open question, when the room asks for more time. Not once the leaderboard is up. */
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

