import { z } from "zod";
import { maxPointsOf } from "@/lib/questions/music";
import { describeAnswer, fromQuestionColumns } from "@/lib/questions/storage";
import { slideImageUrl } from "@/lib/storage/slideImages";
import { checkinFor } from "@/lib/live/checkins";
import { rawSchema, type PlayerView } from "./schema";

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
    // Filled in by the session from the game's own list; the built-in set until then.
    checkin: game.phase === "marking" ? checkinFor(game.id, game.currentRound) : null,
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
