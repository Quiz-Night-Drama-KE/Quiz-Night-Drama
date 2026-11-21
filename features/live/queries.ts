import "server-only";

import { connection } from "next/server";
import { getHost } from "@/lib/auth/host";
import { type Mark, type Standing, standings } from "@/lib/live/scoring";
import type { GamePhase } from "@/lib/live/state";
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
};

/** The organization's running game, with everything the host and venue screen show. */
export async function getRunningGame(): Promise<HostGame | null> {
  await connection();
  const host = await getHost();
  if (!host) return null;
  const { supabase } = host;

  const { data: game } = await supabase
    .from("games")
    .select("id, night_id, pin, phase, current_round, shown, marked_rounds, max_teams, players_per_team, nights!games_night_id_org_id_fkey(title, venue)")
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
  };
}

export type ReadyNight = { id: string; title: string; venue: string; nightDate: string; questionCount: number; roundCount: number; readiness: NightReadiness };

/** Draft nights that could be started now. */
export async function listNightsToStart(): Promise<ReadyNight[]> {
  await connection();
  const host = await getHost();
  if (!host) return [];
  const { data } = await host.supabase
    .from("nights")
    .select("id, title, venue, night_date, rounds!rounds_night_id_fkey(id, planned_count), questions!questions_night_id_fkey(round_id, status)")
    .eq("org_id", host.orgId)
    .eq("status", "draft")
    .order("night_date");
  // Only nights that can start now: full rounds, nothing left to review.
  return (data ?? []).flatMap((night) => {
    const progress = night.rounds.map((round) => ({
      plannedCount: round.planned_count,
      questionCount: night.questions.filter((question) => question.round_id === round.id).length,
    }));
    const pending = night.questions.filter((question) => question.status === "pending").length;
    const readiness = nightReadiness(progress, pending);
    if (readiness.blocker) return [];
    return [{
      id: night.id,
      title: night.title,
      venue: night.venue ?? "",
      nightDate: night.night_date,
      questionCount: readiness.questionCount,
      roundCount: night.rounds.length,
      readiness,
    }];
  });
}
