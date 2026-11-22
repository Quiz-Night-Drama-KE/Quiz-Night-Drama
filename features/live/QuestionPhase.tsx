"use client";

import { Chip } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { QuestionTypeChip } from "@/features/questions/questionTypes";
import type { HostStep } from "@/lib/live/state";
import { describeAnswer } from "@/lib/questions/storage";
import { CheckinTally } from "./CheckinTally";
import { QuestionClock } from "./CountdownRing";
import { MusicClipPlayer } from "./MusicClipPlayer";
import type { AnswerOf } from "./hostHelpers";
import type { HostGame } from "./queries";

type QuestionPhaseProps = {
  game: HostGame;
  roundIndex: number;
  isPending: boolean;
  onStep: (step: HostStep) => void;
  answerOf: AnswerOf;
};

/** The round in progress: the latest revealed question, its answer and who has answered. */
export function QuestionPhase({ game, roundIndex, isPending, onStep, answerOf }: Readonly<QuestionPhaseProps>) {
  const round = game.rounds.find((entry) => entry.number === roundIndex)!;
  const revealed = round.questions.filter((item) => item.position < game.shown);
  const latest = revealed.at(-1);
  const scoredCount = round.questions.filter((item) => item.question.type !== "info").length;
  const latestNumber = revealed.filter((item) => item.question.type !== "info").length;
  const hasMore = game.shown < round.questions.length;
  const answered = latest ? game.teams.filter((team) => answerOf(team.id, latest.id)).length : 0;

  return (
    <section aria-label="Current question" className="grid gap-3 rounded-lg border border-ink-200 bg-white p-4">
      <div className="flex flex-wrap items-center gap-2">
        <Chip>
          Round {round.number + 1} of {game.rounds.length}: {round.topic}
        </Chip>
        {latest && <QuestionTypeChip type={latest.question.type} />}
      </div>
      {latest && (
        <>
          <div className="flex items-center justify-between gap-3">
            <h2 className="font-display text-xl font-extrabold">{latest.question.type === "info" ? "Info slide" : `Question ${latestNumber} of ${scoredCount}`}</h2>
            {latest.question.type !== "info" && <QuestionClock secondsLeft={game.secondsLeft} questionId={latest.id} total={game.questionSeconds} size="sm" />}
          </div>
          <p className="text-lg">{latest.question.text}</p>
          {latest.question.type === "music" && (
            <MusicClipPlayer key={latest.id} videoId={latest.question.videoId} start={latest.question.start} duration={latest.question.duration} />
          )}
          {latest.question.type === "info" ? (
            <CheckinTally game={game} questionId={latest.id} slide={latest.question} answerOf={answerOf} />
          ) : (
            <>
              <p className="text-[0.95rem]">
                Answer: <b className="text-success">{describeAnswer(latest.question)}</b>
              </p>
              <p className="text-sm text-ink-600" aria-live="polite">
                {answered} of {game.teams.length} teams have answered.
              </p>
            </>
          )}
        </>
      )}
      <div className="flex flex-wrap gap-2">
        {hasMore && (
          <Button disabled={isPending} onClick={() => onStep("revealNext")}>
            Next question
          </Button>
        )}
        <Button variant={hasMore ? "outline" : "default"} disabled={isPending} onClick={() => onStep("endRound")}>
          End round and mark
        </Button>
      </div>
    </section>
  );
}
