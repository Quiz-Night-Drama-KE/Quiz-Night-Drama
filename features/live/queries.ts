import "server-only";

import { cache } from "react";
import { connection } from "next/server";
import { getHost } from "@/lib/auth/host";
import { leaderboard, roundResults, standingsFromTotals } from "@/lib/live/scoring";
import type { GamePhase, RevealStep } from "@/lib/live/state";
import { fromQuestionColumns } from "@/lib/questions/storage";
import { maxPointsOf } from "@/lib/questions/music";
import { gameStage } from "@/lib/live/gameStage";
import { selectAllPages } from "@/lib/supabase/selectAllPages";
import { type GameAnswer, type GameDispute, type GameTeam, type HostGame, type RunningGameSummary, secondsLeft } from "./hostGameTypes";

export * from "./hostGameTypes";

/** How long the venue screen keeps showing the winner of a night that has just ended. */
const WINNER_ON_SCREEN_HOURS = 3;

/**
 * The organization's running game, with everything the host and venue screen show. With
 * `recentWinner`, a night that ended on its winner's reveal in the last few hours counts too,
 * so the venue screen keeps the winner up after the quiz closes.
 */
export async function getRunningGame({ recentWinner = false }: { recentWinner?: boolean } = {}): Promise<HostGame | null> {
  await connection();
  const host = await getHost();
  if (!host) return null;
  const { supabase } = host;

  const columns = "id, night_id, pin, phase, current_round, shown, marked_rounds, reveal_step, max_teams, players_per_team, question_seconds, extra_seconds, revealed_at, leaderboard_shown, checkins, nights!games_night_id_org_id_fkey(title, venue)";
  const { data: running } = await supabase.from("games").select(columns).eq("org_id", host.orgId).neq("phase", "closed").maybeSingle();
  const { data: ended } =
    running || !recentWinner
      ? { data: null }
      : await supabase
          .from("games")
          .select(columns)
          .eq("org_id", host.orgId)
          .eq("phase", "closed")
          .eq("reveal_step", 1)
          .gte("closed_at", new Date(Date.now() - WINNER_ON_SCREEN_HOURS * 3_600_000).toISOString())
          .order("closed_at", { ascending: false })
          .limit(1)
          .maybeSingle();
  const game = running ?? ended;
  if (!game) return null;

  const [{ data: slots }, { data: teams }, answers, { data: disputes }, { data: votes }] = await Promise.all([
    supabase.from("game_questions").select("question_id, round_number, round_topic, position, points_multiplier").eq("game_id", game.id).order("round_number").order("position"),
    supabase.from("teams").select("id, name, avatar, colour").eq("game_id", game.id).order("joined_at"),
    // A busy night has more than the 1000 answers one request returns.
    selectAllPages((from, to) =>
      supabase.from("answers").select("team_id, question_id, payload, auto_correct, auto_points, override, override_points, is_close_match, answer_ms").eq("game_id", game.id).order("team_id").order("question_id").range(from, to),
    ),
    supabase.from("disputes").select("id, team_id, question_id, note, status, reply").eq("game_id", game.id).order("created_at"),
    supabase.from("checkin_votes").select("choice").eq("game_id", game.id).eq("round_number", game.current_round),
  ]);
  const questionIds = (slots ?? []).map((slot) => slot.question_id);
  const { data: questionRows } = questionIds.length
    ? await supabase.from("questions").select("id, type, text, body, options, answer").in("id", questionIds)
    : { data: [] };
  const questions = new Map((questionRows ?? []).map((row) => [row.id, fromQuestionColumns(row)]));

  const rounds: HostGame["rounds"] = [];
  for (const slot of slots ?? []) {
    const question = questions.get(slot.question_id);
    if (!question) continue;
    let round = rounds.find((entry) => entry.number === slot.round_number);
    if (!round) {
      round = { number: slot.round_number, topic: slot.round_topic, questions: [] };
      rounds.push(round);
    }
    round.questions.push({ id: slot.question_id, round: slot.round_number, position: slot.position, question, multiplier: slot.points_multiplier });
  }

  // Scores count every question asked so far: each is marked when its time is up (unmarked answers score 0).
  const asked = rounds
    .flatMap((round) => round.questions)
    .filter((item) => item.round < game.marked_rounds || (item.round === game.current_round && game.phase === "question" && item.position < game.shown));
  const scored = new Set(asked.filter((item) => item.question.type !== "info").map((item) => item.id));
  const multiplierOf = new Map(rounds.flatMap((round) => round.questions).map((item) => [item.id, item.multiplier]));
  const latestId = game.phase === "question" ? asked.findLast((item) => item.round === game.current_round)?.id : undefined;
  const scoredBefore = new Set([...scored].filter((questionId) => questionId !== latestId));
  const gameAnswers: GameAnswer[] = (answers ?? []).map((answer) => ({
    teamId: answer.team_id,
    questionId: answer.question_id,
    payload: answer.payload,
    isCloseMatch: answer.is_close_match,
    autoCorrect: answer.auto_correct,
    override: answer.override,
    autoPoints: answer.auto_points,
    overridePoints: answer.override_points,
    maxPoints: maxPointsOf(questions.get(answer.question_id)) * (multiplierOf.get(answer.question_id) ?? 1),
    answerMs: answer.answer_ms,
  }));
  const gameTeams: GameTeam[] = (teams ?? []).map((team) => ({ id: team.id, name: team.name, avatar: team.avatar ?? 0, colour: team.colour ?? 0 }));
  // The database sums the running scores; here they're only ranked and named.
  const { data: totals, error: standingsError } = await supabase.rpc("game_standings", {
    standings_game_id: game.id,
    scored_question_ids: [...scored],
    scored_before_question_ids: [...scoredBefore],
  });
  if (standingsError) throw new Error(`Couldn't load the scores: ${standingsError.message}`);
  const standingsNow = standingsFromTotals(gameTeams, (totals ?? []).map((row) => ({ teamId: row.team_id, score: row.score, timeMs: row.time_ms })));
  const standingsBefore = standingsFromTotals(gameTeams, (totals ?? []).map((row) => ({ teamId: row.team_id, score: row.score_before, timeMs: row.time_ms_before })));
  const night = Array.isArray(game.nights) ? game.nights[0] : game.nights;

  return {
    id: game.id,
    nightId: game.night_id,
    pin: game.pin,
    phase: game.phase as GamePhase,
    currentRound: game.current_round,
    shown: game.shown,
    markedRounds: game.marked_rounds,
    revealStep: (game.reveal_step ?? null) as RevealStep,
    // The host's +15s count as part of this question's time.
    questionSeconds: game.question_seconds + game.extra_seconds,
    secondsLeft: secondsLeft(game.phase, game.revealed_at, game.question_seconds + game.extra_seconds),
    title: night?.title ?? "Quiz night",
    venue: night?.venue ?? "",
    maxTeams: game.max_teams,
    playersPerTeam: game.players_per_team,
    rounds,
    teams: gameTeams,
    answers: gameAnswers,
    leaderboardShown: game.leaderboard_shown,
    checkins: game.checkins,
    checkinCounts: [0, 1, 2, 3].map((choice) => (votes ?? []).filter((vote) => vote.choice === choice).length),
    leaderboard: leaderboard(standingsNow, standingsBefore),
    disputes: (disputes ?? []).map((dispute) => ({
      id: dispute.id,
      teamId: dispute.team_id,
      questionId: dispute.question_id,
      note: dispute.note,
      status: dispute.status as GameDispute["status"],
      reply: dispute.reply,
    })),
    standings: standingsNow,
    roundResults: roundResults(
      teams ?? [],
      rounds.map((round) => ({ ...round, questions: round.questions.map((item) => ({ id: item.id, isScored: item.question.type !== "info" })) })),
      gameAnswers,
      game.marked_rounds,
    ),
  };
}


/**
 * The title of the night the host's organization is running now, or null when nothing is live.
 * Only one game runs at a time. Cached per request: the header asks from more than one place.
 */
export const runningGameTitle = cache(async (): Promise<RunningGameSummary | null> => {
  await connection();
  const host = await getHost();
  if (!host) return null;
  const { data } = await host.supabase
    .from("games")
    .select("night_id, phase, current_round, nights!games_night_id_org_id_fkey(title)")
    .eq("org_id", host.orgId)
    .neq("phase", "closed")
    .limit(1)
    .maybeSingle();
  if (!data) return null;
  const { count } = await host.supabase.from("rounds").select("id", { count: "exact", head: true }).eq("night_id", data.night_id);
  return { title: data.nights?.title || "Quiz night", stage: gameStage(data.phase, data.current_round, count ?? 0) };
});

