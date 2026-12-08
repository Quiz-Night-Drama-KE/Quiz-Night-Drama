"use client";

import { Chip } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { QuestionTypeChip } from "@/features/questions/questionTypes";
import type { HostStep } from "@/lib/live/state";
import { describeAnswer } from "@/lib/questions/storage";
import { CheckinTally } from "./CheckinTally";
import { CountdownRing } from "./CountdownRing";
import { useCountdown } from "./useCountdown";
import { MusicClipPlayer } from "./MusicClipPlayer";
import { addTime, showLeaderboard } from "./actions";
import type { AnswerOf, RunAction } from "./hostHelpers";
import type { HostGame } from "./queries";

type QuestionPhaseProps = {
  game: HostGame;
  roundIndex: number;
  isPending: boolean;
  onStep: (step: HostStep) => void;
  answerOf: AnswerOf;
  run: RunAction;
};

/** The round in progress: the latest revealed question, its answer and who has answered. */
export function QuestionPhase({ game, roundIndex, isPending, onStep, answerOf, run }: Readonly<QuestionPhaseProps>) {
  const round = game.rounds.find((entry) => entry.number === roundIndex)!;
  const revealed = round.questions.filter((item) => item.position < game.shown);
  const latest = revealed.at(-1);
  const scoredCount = round.questions.filter((item) => item.question.type !== "info").length;
  const latestNumber = revealed.filter((item) => item.question.type !== "info").length;
  const hasMore = game.shown < round.questions.length;
  const answeredTeams = latest
    ? game.teams
        .flatMap((team) => {
          const answer = answerOf(team.id, latest.id);
          return answer ? [{ team, answer }] : [];
        })
        .sort((a, b) => (a.answer.answerMs ?? Number.MAX_SAFE_INTEGER) - (b.answer.answerMs ?? Number.MAX_SAFE_INTEGER))
    : [];
  const allTeamsAnswered = game.teams.length > 0 && answeredTeams.length === game.teams.length;
  const isInfo = latest?.question.type === "info";
  const remaining = useCountdown(isInfo ? null : game.secondsLeft, latest?.id ?? null);
  // The host may close a scored question early once every team has locked in an answer.
  const isTimeUp = remaining === null || remaining === 0;
  const wait = isTimeUp || game.leaderboardShown ? "" : ` in ${remaining}s`;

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
            {!isInfo && !game.leaderboardShown && (
              <div className="flex items-center gap-2">
                {!isTimeUp && (
                  <Button size="sm" variant="outline" disabled={isPending} onClick={() => run(() => addTime(game.id))}>
                    +15s
                  </Button>
                )}
                <CountdownRing remaining={remaining} total={game.questionSeconds} size="sm" />
              </div>
            )}
          </div>
          <p className="text-lg">{latest.question.text}</p>
          {!isInfo && (
            <div aria-live="polite" className="grid gap-2">
              <p className="text-sm text-ink-600">
                {answeredTeams.length} of {game.teams.length} teams have answered.
              </p>
              {answeredTeams.length > 0 && (
                <ul aria-label="Teams who have answered" className="flex flex-wrap gap-1.5">
                  {answeredTeams.map(({ team }) => (
                    <li key={team.id}>
                      <Chip variant="success">{team.name}</Chip>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}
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
            </>
          )}
        </>
      )}
      {game.leaderboardShown && <p className="text-sm font-bold text-success">The answer is on the venue screen.</p>}
      <div className="flex flex-wrap gap-2">
        {/* After each scored question: show its answer, then move on. Standings wait for the end of the round. */}
        {!isInfo && !game.leaderboardShown ? (
          <Button disabled={isPending || (!isTimeUp && !allTeamsAnswered)} onClick={() => run(() => showLeaderboard(game.id))}>
            {isTimeUp ? "Show answer" : allTeamsAnswered ? "Show answer now" : `Show answer${wait}`}
          </Button>
        ) : /* End round only after the last question: marking mid-round would drop the questions not yet asked. */
        hasMore ? (
          <Button disabled={isPending || (!isTimeUp && !game.leaderboardShown)} onClick={() => onStep("revealNext")}>
            Next question{wait}
          </Button>
        ) : (
          <Button disabled={isPending || (!isTimeUp && !game.leaderboardShown)} onClick={() => onStep("endRound")}>
            End round and mark{wait}
          </Button>
        )}
      </div>
    </section>
  );
}
