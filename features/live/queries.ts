import "server-only";

import { cache } from "react";
import { connection } from "next/server";
import { getHost } from "@/lib/auth/host";
import { type Mark, type RoundResults, roundResults, type Standing, standings } from "@/lib/live/scoring";
import type { GamePhase, RevealStep } from "@/lib/live/state";
import { type NightReadiness, nightReadiness } from "@/lib/nights/readiness";
import { fromQuestionColumns } from "@/lib/questions/storage";
import type { Question } from "@/lib/questions/types";

export type GameQuestion = { id: string; round: number; position: number; question: Question };
export type GameAnswer = { teamId: string; questionId: string; payload: unknown; isCloseMatch: boolean } & Mark;
export type GameDispute = { id: string; teamId: string; questionId: string; note: string; status: "open" | "awarded" | "kept"; reply: string };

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
  title: string;
  venue: string;
  /** The host's limits for this game, or null for none. */
  maxTeams: number | null;
  playersPerTeam: number | null;
  rounds: { number: number; topic: string; questions: GameQuestion[] }[];
  teams: { id: string; name: string }[];
  answers: GameAnswer[];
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
    .select("id, night_id, pin, phase, current_round, shown, marked_rounds, reveal_step, max_teams, players_per_team, nights!games_night_id_org_id_fkey(title, venue)")
    .eq("org_id", host.orgId)
    .neq("phase", "closed")
    .maybeSingle();
  if (!game) return null;

  const [{ data: slots }, { data: teams }, { data: answers }, { data: disputes }] = await Promise.all([
    supabase.from("game_questions").select("question_id, round_number, round_topic, position").eq("game_id", game.id).order("round_number").order("position"),
    supabase.from("teams").select("id, name").eq("game_id", game.id).order("joined_at"),
    supabase.from("answers").select("team_id, question_id, payload, auto_correct, override, is_close_match").eq("game_id", game.id),
    supabase.from("disputes").select("id, team_id, question_id, note, status, reply").eq("game_id", game.id).order("created_at"),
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
    round.questions.push({ id: slot.question_id, round: slot.round_number, position: slot.position, question });
  }

  const marked = rounds.filter((round) => round.number < game.marked_rounds).flatMap((round) => round.questions);
  const scored = new Set(marked.filter((item) => item.question.type !== "info").map((item) => item.id));
  const gameAnswers: GameAnswer[] = (answers ?? []).map((answer) => ({
    teamId: answer.team_id,
    questionId: answer.question_id,
    payload: answer.payload,
    isCloseMatch: answer.is_close_match,
    autoCorrect: answer.auto_correct,
    override: answer.override,
  }));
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
    title: night?.title ?? "Quiz night",
    venue: night?.venue ?? "",
    maxTeams: game.max_teams,
    playersPerTeam: game.players_per_team,
    rounds,
    teams: teams ?? [],
    answers: gameAnswers,
    disputes: (disputes ?? []).map((dispute) => ({
      id: dispute.id,
      teamId: dispute.team_id,
      questionId: dispute.question_id,
      note: dispute.note,
      status: dispute.status as GameDispute["status"],
      reply: dispute.reply,
    })),
    standings: standings(teams ?? [], gameAnswers.map((answer) => ({ teamId: answer.teamId, questionId: answer.questionId, mark: answer })), scored),
    roundResults: roundResults(
      teams ?? [],
      rounds.map((round) => ({ ...round, questions: round.questions.map((item) => ({ id: item.id, isScored: item.question.type !== "info" })) })),
      gameAnswers,
      game.marked_rounds,
    ),
  };
}

export type ReadyNight = {
  id: string;
  title: string;
  venue: string;
  nightDate: string;
  questionCount: number;
  roundCount: number;
  readiness: NightReadiness;
  /** The limits saved on the night's venue, or null for none. */
  venueDefaults: { maxTeams: number | null; playersPerTeam: number | null };
  /** Questions still to review, by round. */
  toReview: { roundId: string | null; topic: string; questionIds: string[] }[];
  /** Rounds with fewer questions than planned. */
  shortRounds: { roundId: string; topic: string; missing: number }[];
};

/** Every draft night, with what (if anything) stands between it and going live. */
export async function listNightsToStart(): Promise<ReadyNight[]> {
  await connection();
  const host = await getHost();
  if (!host) return [];
  const [{ data }, { data: venues }] = await Promise.all([
    host.supabase
      .from("nights")
      .select("id, title, venue, night_date, rounds!rounds_night_id_fkey(id, topic, position, planned_count), questions!questions_night_id_fkey(id, round_id, status)")
      .eq("org_id", host.orgId)
      .eq("status", "draft")
      .order("night_date"),
    host.supabase.from("venues").select("name, default_max_teams, default_players_per_team").eq("org_id", host.orgId),
  ]);
  const limitsByVenue = new Map((venues ?? []).map((venue) => [venue.name.trim().toLowerCase(), { maxTeams: venue.default_max_teams, playersPerTeam: venue.default_players_per_team }]));
  return (data ?? []).map((night) => {
    const rounds = [...night.rounds].sort((a, b) => a.position - b.position);
    const countIn = (roundId: string) => night.questions.filter((question) => question.round_id === roundId).length;
    const progress = rounds.map((round) => ({ plannedCount: round.planned_count, questionCount: countIn(round.id) }));
    const pending = night.questions.filter((question) => question.status === "pending");
    const toReview = [...rounds.map((round) => ({ id: round.id as string | null, topic: round.topic })), { id: null, topic: "" }].flatMap((round) => {
      const questionIds = pending.filter((question) => question.round_id === round.id).map((question) => question.id);
      return questionIds.length ? [{ roundId: round.id, topic: round.topic, questionIds }] : [];
    });
    const readiness = nightReadiness(progress, pending.length);
    return {
      id: night.id,
      title: night.title,
      venue: night.venue ?? "",
      nightDate: night.night_date,
      questionCount: readiness.questionCount,
      roundCount: rounds.length,
      readiness,
      venueDefaults: limitsByVenue.get((night.venue ?? "").trim().toLowerCase()) ?? { maxTeams: null, playersPerTeam: null },
      toReview,
      shortRounds: rounds.flatMap((round) => {
        const missing = round.planned_count - countIn(round.id);
        return missing > 0 ? [{ roundId: round.id, topic: round.topic, missing }] : [];
      }),
    };
  });
}

/** Whether the host's organization has a game running now. Cached per request: the header asks twice. */
export const hasRunningGame = cache(async (): Promise<boolean> => {
  await connection();
  const host = await getHost();
  if (!host) return false;
  const { count } = await host.supabase
    .from("games")
    .select("id", { count: "exact", head: true })
    .eq("org_id", host.orgId)
    .neq("phase", "closed");
  return (count ?? 0) > 0;
});
