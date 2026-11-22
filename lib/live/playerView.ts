import { z } from "zod";
import { describeAnswer, fromQuestionColumns } from "@/lib/questions/storage";
import { slideImageUrl } from "@/lib/storage/slideImages";
import type { OpenQuestion } from "./answers";
import { GAME_PHASES, type GamePhase } from "./state";

const rawSchema = z.object({
  game: z.object({
    id: z.string(),
    phase: z.enum(GAME_PHASES),
    currentRound: z.number(),
    shown: z.number(),
    markedRounds: z.number(),
    title: z.string().nullable(),
    venue: z.string().nullable(),
  }),
  team: z.object({ id: z.string(), name: z.string() }),
  rounds: z.array(z.object({ number: z.number(), topic: z.string() })),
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
      answer: z.unknown().nullable(),
    }),
  ),
  answers: z.array(z.object({ questionId: z.string(), payload: z.unknown(), correct: z.boolean().nullable() })),
  disputes: z.array(z.object({ questionId: z.string(), status: z.enum(["open", "awarded", "kept"]), reply: z.string() })),
});

export type CurrentQuestion = OpenQuestion & { number: number | null; myAnswer: string | string[] | null };

export type MarkedQuestion = {
  id: string;
  number: number;
  text: string;
  myAnswer: string;
  isCorrect: boolean;
  correctAnswer: string;
  dispute: { status: "open" | "awarded" | "kept"; reply: string } | null;
};

export type PlayerView = {
  gameId: string;
  title: string;
  venue: string;
  phase: GamePhase;
  team: { id: string; name: string };
  score: number;
  round: { number: number; topic: string } | null;
  /** The open round's revealed questions, while answers are being taken. */
  current: CurrentQuestion[];
  /** Marked rounds, newest first. */
  marked: { number: number; topic: string; score: number; total: number; questions: MarkedQuestion[] }[];
};

const valueOf = (payload: unknown): string | string[] | null => {
  const parsed = z.object({ value: z.union([z.string(), z.array(z.string())]) }).safeParse(payload);
  return parsed.success ? parsed.data.value : null;
};

function displayAnswer(value: string | string[] | null, isReorder: boolean): string {
  if (value === null || value === "" || (Array.isArray(value) && !value.length)) return "(blank)";
  if (!Array.isArray(value)) return value;
  return value.join(isReorder ? " → " : ", ");
}

/** Builds a team's view from player_game_data, or null when the data isn't valid. */
export function buildPlayerView(raw: unknown): PlayerView | null {
  const parsed = rawSchema.safeParse(raw);
  if (!parsed.success) return null;
  const { game, team, rounds, questions, answers, disputes } = parsed.data;
  const answerFor = (questionId: string) => answers.find((answer) => answer.questionId === questionId);
  const topicOf = (round: number) => rounds.find((entry) => entry.number === round)?.topic ?? "";

  // Question numbers count scored questions only; info slides aren't numbered.
  const numbered = (round: number) => {
    let count = 0;
    return questions
      .filter((question) => question.round === round)
      .map((question) => ({ question, number: question.type === "info" ? null : ++count }));
  };

  const current =
    game.phase === "question"
      ? numbered(game.currentRound).map(({ question, number }) => ({
          id: question.id,
          type: question.type,
          text: question.text,
          body: question.body,
          options: question.options,
          items: question.items,
          unit: question.unit,
          imageUrl: slideImageUrl(question.image),
          checkinOptions: question.checkin ?? null,
          musicAsk: question.musicAsk ?? null,
          number,
          myAnswer: valueOf(answerFor(question.id)?.payload),
        }))
      : [];

  const marked = rounds
    .filter((round) => round.number < game.markedRounds)
    .map((round) => {
      const items = numbered(round.number).flatMap(({ question, number }) => {
        if (number === null) return [];
        const stored = question.answer === null ? null : fromQuestionColumns({ ...question, answer: question.answer as never });
        const answer = answerFor(question.id);
        const dispute = disputes.find((entry) => entry.questionId === question.id);
        return [
          {
            id: question.id,
            number,
            text: question.text,
            myAnswer: displayAnswer(valueOf(answer?.payload), question.type === "reorder"),
            isCorrect: answer?.correct === true,
            correctAnswer: stored ? describeAnswer(stored) : "",
            dispute: dispute ? { status: dispute.status, reply: dispute.reply } : null,
          },
        ];
      });
      return { number: round.number, topic: round.topic, score: items.filter((item) => item.isCorrect).length, total: items.length, questions: items };
    })
    .reverse();

  return {
    gameId: game.id,
    title: game.title ?? "Quiz night",
    venue: game.venue ?? "",
    phase: game.phase,
    team,
    score: marked.reduce((sum, round) => sum + round.score, 0),
    round: game.phase === "lobby" ? null : { number: game.currentRound, topic: topicOf(game.currentRound) },
    current,
    marked,
  };
}
