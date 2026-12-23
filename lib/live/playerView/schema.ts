import { z } from "zod";
import type { Checkin } from "@/lib/live/checkins";
import type { OpenQuestion } from "../answers";
import { GAME_PHASES, type GamePhase } from "../state";

const rawSchema = z.object({
  game: z.object({
    id: z.string(),
    phase: z.enum(GAME_PHASES),
    currentRound: z.number(),
    shown: z.number(),
    markedRounds: z.number(),
    secondsLeft: z.number().nullable().optional(),
    questionSeconds: z.number().optional(),
    leaderboardShown: z.boolean().optional(),
    title: z.string().nullable(),
    venue: z.string().nullable(),
  }),
  team: z.object({ id: z.string(), name: z.string(), avatar: z.number().nullable().optional(), colour: z.number().nullable().optional(), code: z.string().nullable().optional() }),
  result: z
    .object({
      questionId: z.string(),
      answered: z.boolean(),
      points: z.number(),
      maxPoints: z.number(),
      answer: z.string(),
      rank: z.number(),
      score: z.number(),
      teamCount: z.number(),
    })
    .nullable()
    .optional(),
  checkinChoice: z.number().nullable().optional(),
  rounds: z.array(z.object({ number: z.number(), topic: z.string(), questionCount: z.number().optional() })),
  questions: z.array(
    z.object({
      id: z.string(),
      round: z.number(),
      position: z.number(),
      type: z.enum(["button", "checkbox", "reorder", "range", "typeanswer", "music", "info"]),
      text: z.string(),
      body: z.string().nullable(),
      options: z.array(z.string()).nullable(),
      items: z.array(z.string()).nullable(),
      unit: z.string().nullable(),
      image: z.string().nullable().optional(),
      checkin: z.array(z.string()).nullable().optional(),
      musicAsk: z.enum(["song", "artist", "both"]).nullable().optional(),
      multiplier: z.number().optional(),
      answer: z.unknown().nullable(),
    }),
  ),
  answers: z.array(z.object({ questionId: z.string(), payload: z.unknown(), correct: z.boolean().nullable(), points: z.number().nullable().optional() })),
  disputes: z.array(z.object({ questionId: z.string(), status: z.enum(["open", "awarded", "kept"]), reply: z.string() })),
});

export { rawSchema };

/** isBonus: double points (the night's last question, when the host turned it on). */
export type CurrentQuestion = OpenQuestion & { number: number | null; myAnswer: string | string[] | null; isBonus?: boolean };

export type MarkedQuestion = {
  id: string;
  number: number;
  text: string;
  myAnswer: string;
  isCorrect: boolean;
  /** Points earned and what the question was worth: a music question naming song and artist is worth 2. */
  points: number;
  maxPoints: number;
  correctAnswer: string;
  dispute: { status: "open" | "awarded" | "kept"; reply: string } | null;
};

export type PlayerResult = {
  questionId: string;
  answered: boolean;
  points: number;
  maxPoints: number;
  answer: string;
  rank: number;
  score: number;
  teamCount: number;
};

export type PlayerView = {
  gameId: string;
  title: string;
  venue: string;
  phase: GamePhase;
  /** avatar (0–14) and colour (0–7), picked at random when the team joined; code lets the team rejoin on another phone. */
  team: { id: string; name: string; avatar: number; colour: number; code: string | null };
  /** After the host shows the leaderboard: how the team did on the latest question, and its place. */
  result: PlayerResult | null;
  /** Between rounds: the team's pick in the "How's it going?" check-in, or null. */
  checkinChoice: number | null;
  /** Between rounds: the night's check-in for this break, or null when it has none. */
  checkin: Checkin | null;
  score: number;
  round: { number: number; topic: string; questionCount: number } | null;
  /** The open round's revealed questions, while answers are being taken. Only the last (newest) takes answers. */
  current: CurrentQuestion[];
  /** Seconds left to answer the newest question (null when no clock runs), out of the night's seconds per question. */
  secondsLeft: number | null;
  questionSeconds: number;
  /** The current question is closed, including for teams that joined after its results were published. */
  leaderboardShown: boolean;
  /** Marked rounds, newest first. */
  marked: { number: number; topic: string; score: number; total: number; questions: MarkedQuestion[] }[];
};
