"use client";

import { useEffect, useRef } from "react";
import { LoaderCircleIcon } from "@/components/icons";
import { Button } from "@/components/ui/button";
import { CorrectAnswer } from "@/features/questions/CorrectAnswer";
import { StepActions } from "./StepActions";
import { TeamLabel } from "./TeamLabel";
import type { HostStep } from "@/lib/live/state";
import { describeAnswer } from "@/lib/questions/storage";
import { CheckinTally } from "./CheckinTally";
import { CountdownRing } from "../timing/CountdownRing";
import { useAnswerReveal } from "../venueQuestion/useAnswerReveal";
import { useCountdown } from "../timing/useCountdown";
import { MusicClipPlayer } from "../venueQuestion/MusicClipPlayer";
import { addTime, showLeaderboard } from "../actions";
import type { AnswerOf, RunAction } from "./hostHelpers";
import type { HostGame } from "../queries";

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
  const waitingTeams = latest ? game.teams.filter((team) => !answerOf(team.id, latest.id)) : [];
  const allTeamsAnswered = game.teams.length > 0 && answeredTeams.length === game.teams.length;
  const isInfo = latest?.question.type === "info";
  const remaining = useCountdown(isInfo ? null : game.secondsLeft, latest?.id ?? null);
  // The host may close a scored question early once every team has locked in an answer.
  const isTimeUp = remaining === null || remaining === 0;
  const wait = isTimeUp || game.leaderboardShown ? "" : ` in ${remaining}s`;
  // The answer appears after the same short drumroll the venue screen plays.
  const stage = useAnswerReveal(latest?.id ?? null, game.leaderboardShown);
  const isRevealing = !isInfo && (isPending || stage === "revealing");

  // When the clock runs out, close the question by itself: mark it, send results and start the reveal.
  // Once per question; if it fails, the Show answer button below lets the host try again.
  const autoClosedId = useRef<string | null>(null);
  const latestId = latest?.id ?? null;
  useEffect(() => {
    if (!latestId || isInfo || remaining !== 0 || game.leaderboardShown || autoClosedId.current === latestId) return;
    autoClosedId.current = latestId;
    run(() => showLeaderboard(game.id));
  }, [latestId, isInfo, remaining, game.leaderboardShown, game.id, run]);

  return (
    <section aria-label="Current question" className="grid gap-3 rounded-lg border border-ink-200 bg-white p-4">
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
          {/* The answer is what the host glances at, so it sits right under the question. */}
          {!isInfo && <CorrectAnswer className="text-[1.05rem]">{describeAnswer(latest.question)}</CorrectAnswer>}
          {!isInfo && (
            <div aria-live="polite" className="grid gap-2">
              <p className="text-sm text-ink-600">
                {allTeamsAnswered ? "Every team has answered." : `${answeredTeams.length} of ${game.teams.length} teams have answered.`}
              </p>
              {/* Who's still to answer is what the host is waiting on. */}
              {waitingTeams.length > 0 && !game.leaderboardShown && (
                <div className="grid gap-1">
                  <p className="text-sm font-bold">Waiting for</p>
                  <ul aria-label="Teams still to answer" className="flex flex-wrap gap-x-3 gap-y-1.5">
                    {waitingTeams.map((team) => (
                      <li key={team.id}>
                        <TeamLabel team={team} className="text-sm" />
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          )}
          {latest.question.type === "music" && (
            <MusicClipPlayer key={latest.id} videoId={latest.question.videoId} start={latest.question.start} duration={latest.question.duration} />
          )}
          {latest.question.type === "info" && <CheckinTally game={game} questionId={latest.id} slide={latest.question} answerOf={answerOf} />}
        </>
      )}
      {game.leaderboardShown && stage === "revealed" && <p className="text-sm font-bold text-success">The answer is on the venue screen.</p>}
      <StepActions>
        {/* After each scored question its answer shows (by itself when time runs out), then the host moves on.
            Standings wait for the end of the round. */}
        {isRevealing ? (
          <Button disabled>
            <LoaderCircleIcon aria-hidden className="animate-spin" />
            Revealing the answer…
          </Button>
        ) : !isInfo && !game.leaderboardShown && (isTimeUp || allTeamsAnswered) ? (
          <Button onClick={() => run(() => showLeaderboard(game.id))}>{isTimeUp ? "Show answer" : "Show answer now"}</Button>
        ) : !isInfo && !game.leaderboardShown ? (
          <Button disabled>{hasMore ? "Next question" : "End round and mark"}{wait}</Button>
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
      </StepActions>
    </section>
  );
}
