import { pointsFor } from "@/lib/live/scoring";
import { describeAnswer } from "@/lib/questions/storage";
import type { HostGame } from "../queries";

export type QuestionResult = {
  questionId: string;
  answered: boolean;
  points: number;
  maxPoints: number;
  answer: string;
  rank: number;
  score: number;
  teamCount: number;
};

export function questionResults(game: HostGame, questionId: string): Record<string, QuestionResult> {
  const slot = game.rounds.flatMap((round) => round.questions).find((item) => item.id === questionId);
  const answer = slot ? describeAnswer(slot.question) : "";
  const results: Record<string, QuestionResult> = {};
  for (const entry of game.standings) {
    const given = game.answers.find((item) => item.teamId === entry.teamId && item.questionId === questionId);
    results[entry.teamId] = {
      questionId,
      answered: !!given,
      points: pointsFor(given),
      maxPoints: given?.maxPoints ?? (slot?.multiplier ?? 1),
      answer,
      rank: entry.rank,
      score: entry.score,
      teamCount: game.standings.length,
    };
  }
  return results;
}
