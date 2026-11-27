import { z } from "zod";
import { describeAnswer, fromQuestionColumns } from "@/lib/questions/storage";
import { slideImageUrl } from "@/lib/storage/slideImages";
import type { OpenQuestion } from "./answers";
import { GAME_PHASES, type GamePhase } from "./state";
import { maxPointsOf } from "@/lib/questions/music";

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

const valueOf = (payload: unknown): string | string[] | null => {
  const parsed = z.object({ value: z.union([z.string(), z.array(z.string())]) }).safeParse(payload);
  return parsed.success ? parsed.data.value : null;
};

function displayAnswer(value: string | string[] | null, isReorder: boolean): string {
  if (value === null || value === "" || (Array.isArray(value) && !value.length)) return "(blank)";
  if (!Array.isArray(value)) return value;
  // Music answers are [song, artist]; leave out a part left blank or not asked.
  return isReorder ? value.join(" → ") : value.filter(Boolean).join(", ") || "(blank)";
}

/** Builds a team's view from player_game_data, or null when the data isn't valid. */
export function buildPlayerView(raw: unknown): PlayerView | null {
  const parsed = rawSchema.safeParse(raw);
  if (!parsed.success) return null;
  const { game, team, rounds, questions, answers, disputes, result, checkinChoice } = parsed.data;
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
          isBonus: (question.multiplier ?? 1) > 1,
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
            // Older games have no points: a right answer is worth 1.
            points: answer?.points ?? (answer?.correct === true ? 1 : 0),
            maxPoints: maxPointsOf(stored) * (question.multiplier ?? 1),
            correctAnswer: stored ? describeAnswer(stored) : "",
            dispute: dispute ? { status: dispute.status, reply: dispute.reply } : null,
          },
        ];
      });
      return { number: round.number, topic: round.topic, score: items.reduce((sum, item) => sum + item.points, 0), total: items.reduce((sum, item) => sum + item.maxPoints, 0), questions: items };
    })
    .reverse();

  return {
    gameId: game.id,
    title: game.title ?? "Quiz night",
    venue: game.venue ?? "",
    phase: game.phase,
    team: { id: team.id, name: team.name, avatar: team.avatar ?? 0, colour: team.colour ?? 0, code: team.code ?? null },
    // Mid-round, the latest result has the up-to-date score; otherwise add up the marked rounds.
    score: result?.score ?? marked.reduce((sum, round) => sum + round.score, 0),
    result: result ?? null,
    checkinChoice: checkinChoice ?? null,
    round:
      game.phase === "lobby"
        ? null
        : {
            number: game.currentRound,
            topic: topicOf(game.currentRound),
            questionCount: rounds.find((entry) => entry.number === game.currentRound)?.questionCount ?? 0,
          },
    current,
    secondsLeft: game.secondsLeft ?? null,
    questionSeconds: game.questionSeconds ?? 30,
    leaderboardShown: game.leaderboardShown ?? false,
    marked,
  };
}
