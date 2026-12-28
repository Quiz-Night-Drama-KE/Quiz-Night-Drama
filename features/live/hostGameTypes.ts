import type { LeaderboardRow, Mark, RoundResults, Standing } from "@/lib/live/scoring";
import type { GamePhase, RevealStep } from "@/lib/live/state";
import type { Question } from "@/lib/questions/types";

export type GameQuestion = { id: string; round: number; position: number; question: Question; multiplier?: number };
export type GameAnswer = { teamId: string; questionId: string; payload: unknown; isCloseMatch: boolean; answerMs?: number | null } & Mark;
export type GameTeam = { id: string; name: string; avatar?: number; colour?: number };
export type GameDispute = { id: string; teamId: string; questionId: string; note: string; status: "open" | "awarded" | "kept"; reply: string };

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
  revealStep: RevealStep;
  questionSeconds: number;
  secondsLeft: number | null;
  title: string;
  venue: string;
  maxTeams: number | null;
  playersPerTeam: number | null;
  rounds: { number: number; topic: string; questions: GameQuestion[] }[];
  teams: GameTeam[];
  answers: GameAnswer[];
  leaderboardShown: boolean;
  leaderboard: LeaderboardRow[];
  checkinCounts: number[];
  checkins?: unknown;
  disputes: GameDispute[];
  standings: Standing[];
  roundResults: RoundResults[];
};

export type RunningGameSummary = { title: string; stage: string };
