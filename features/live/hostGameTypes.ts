import type { LeaderboardRow, Mark, RoundResults, Standing } from "@/lib/live/scoring";
import type { GamePhase, RevealStep } from "@/lib/live/state";
import type { Question } from "@/lib/questions/types";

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
  /** The check-in after each round, frozen at Go live (null entry: none that break); null for older games. */
  checkins?: unknown;
  disputes: GameDispute[];
  standings: Standing[];
  /** Every marked round's results, per team and question. */
  roundResults: RoundResults[];
};

/** The running game for the header: its night's title and where it is ("Lobby", "Round 2 of 4", "The break"). */
export type RunningGameSummary = { title: string; stage: string };
