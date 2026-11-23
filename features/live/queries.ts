import "server-only";

import { cache } from "react";
import { connection } from "next/server";
import { getHost } from "@/lib/auth/host";
import { leaderboard, type LeaderboardRow, type Mark, type RoundResults, roundResults, type Standing, standings } from "@/lib/live/scoring";
import type { GamePhase, RevealStep } from "@/lib/live/state";
import { fromQuestionColumns } from "@/lib/questions/storage";
import type { Question } from "@/lib/questions/types";
import { maxPointsOf } from "@/lib/questions/music";

/** multiplier: 2 on the final question when the night has double points, else 1. */
export type GameQuestion = { id: string; round: number; position: number; question: Question; multiplier?: number };
/** answerMs: how long the team took to lock in, which breaks ties on points. */
export type GameAnswer = { teamId: string; questionId: string; payload: unknown; isCloseMatch: boolean; answerMs?: number | null } & Mark;
/** avatar (0–14) and colour (0–7): picked at random when the team joins. */
export type GameTeam = { id: string; name: string; avatar?: number; colour?: number };
export type GameDispute = { id: string; teamId: string; questionId: string; note: string; status: "open" | "awarded" | "kept"; reply: string };

/** Whole seconds left on the newest question: the same rule as private.seconds_left in the database. */
export function secondsLeft(phase: string, revealedAt: string | null, questionSeconds: number, now = Date.now()): number | null {
  if (phase !== "question" || !revealedAt) return null;
  return Math.max(0, Math.ceil((new Date(revealedAt).getTime() + questionSeconds * 1000 - now) / 1000));
}

export type HostGame = {
  id: string;
  nightId: string;
  pin: string;
  phase: GamePhase;
  currentRound: number;
  shown: number;
  markedRounds: number;
  /** During the break: the podium place on the venue screen, or null for none yet. */
  revealStep: RevealStep;
  /** How long teams get per question, and seconds left on the newest one (null outside a question). */
  questionSeconds: number;
  secondsLeft: number | null;
  title: string;
  venue: string;
  /** The host's limits for this game, or null for none. */
  maxTeams: number | null;
  playersPerTeam: number | null;
  rounds: { number: number; topic: string; questions: GameQuestion[] }[];
  teams: GameTeam[];
  answers: GameAnswer[];
  /** The leaderboard is on the venue screen (after a question's time is up, until the next one). */
  leaderboardShown: boolean;
  /** Standings after the latest question, with each team's movement. */
  leaderboard: LeaderboardRow[];
  /** Between rounds: teams per answer (4) in the "How's it going?" check-in for the round just played. */
  checkinCounts: number[];
  disputes: GameDispute[];
  standings: Standing[];
  /** Every marked round's results, per team and question. */
  roundResults: RoundResults[];
};

/** The organization's running game, with everything the host and venue screen show. */
export async function getRunningGame(): Promise<HostGame | null> {
  await connection();
  const host = await getHost();
  if (!host) return null;
  const { supabase } = host;

  const { data: game } = await supabase
    .from("games")
    .select("id, night_id, pin, phase, current_round, shown, marked_rounds, reveal_step, max_teams, players_per_team, question_seconds, extra_seconds, revealed_at, leaderboard_shown, nights!games_night_id_org_id_fkey(title, venue)")
    .eq("org_id", host.orgId)
    .neq("phase", "closed")
    .maybeSingle();
  if (!game) return null;

  const [{ data: slots }, { data: teams }, { data: answers }, { data: disputes }, { data: votes }] = await Promise.all([
    supabase.from("game_questions").select("question_id, round_number, round_topic, position, points_multiplier").eq("game_id", game.id).order("round_number").order("position"),
    supabase.from("teams").select("id, name, avatar, colour").eq("game_id", game.id).order("joined_at"),
    supabase.from("answers").select("team_id, question_id, payload, auto_correct, auto_points, override, override_points, is_close_match, answer_ms").eq("game_id", game.id),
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
  const marks = gameAnswers.map((answer) => ({ teamId: answer.teamId, questionId: answer.questionId, mark: answer, answerMs: answer.answerMs }));
  const standingsNow = standings(gameTeams, marks, scored);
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
    checkinCounts: [0, 1, 2, 3].map((choice) => (votes ?? []).filter((vote) => vote.choice === choice).length),
    leaderboard: leaderboard(standingsNow, standings(gameTeams, marks, scoredBefore)),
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
export const runningGameTitle = cache(async (): Promise<string | null> => {
  await connection();
  const host = await getHost();
  if (!host) return null;
  const { data } = await host.supabase
    .from("games")
    .select("nights!games_night_id_org_id_fkey(title)")
    .eq("org_id", host.orgId)
    .neq("phase", "closed")
    .limit(1)
    .maybeSingle();
  if (!data) return null;
  return data.nights?.title || "Quiz night";
});
