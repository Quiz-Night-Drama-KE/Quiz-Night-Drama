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
      type: z.enum(["button", "checkbox", "reorder", "range", "typeanswer", "music"]),
      text: z.string(),
      options: z.array(z.string()).nullable(),
      items: z.array(z.string()).nullable(),
      unit: z.string().nullable(),
      musicAsk: z.enum(["song", "artist", "both"]).nullable().optional(),
      multiplier: z.number().optional(),
      answer: z.unknown().nullable(),
    }),
  ),
  answers: z.array(z.object({ questionId: z.string(), payload: z.unknown(), correct: z.boolean().nullable(), points: z.number().nullable().optional() })),
  disputes: z.array(z.object({ questionId: z.string(), status: z.enum(["open", "awarded", "kept"]), reply: z.string() })),
});

export { rawSchema };

export type CurrentQuestion = OpenQuestion & { number: number; myAnswer: string | string[] | null; isBonus?: boolean };

export type MarkedQuestion = {
  id: string;
  number: number;
  text: string;
  myAnswer: string;
  isCorrect: boolean;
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
  team: { id: string; name: string; avatar: number; colour: number; code: string | null };
  result: PlayerResult | null;
  checkinChoice: number | null;
  checkin: Checkin | null;
  score: number;
  round: { number: number; topic: string; questionCount: number } | null;
  current: CurrentQuestion[];
  secondsLeft: number | null;
  questionSeconds: number;
  leaderboardShown: boolean;
  marked: { number: number; topic: string; score: number; total: number; questions: MarkedQuestion[] }[];
};
