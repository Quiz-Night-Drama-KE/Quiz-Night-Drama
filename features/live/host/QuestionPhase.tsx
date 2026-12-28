"use client";

import { LoaderCircleIcon, MusicIcon } from "@/components/icons";
import { Button } from "@/components/ui/button";
import { CorrectAnswer } from "@/features/questions/CorrectAnswer";
import type { HostStep } from "@/lib/live/state";
import { describeAnswer } from "@/lib/questions/storage";
import { StepPanel } from "./StepPanel";
import { TeamLabel } from "./TeamLabel";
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

export function QuestionPhase({ game, roundIndex, isPending, onStep, answerOf, run }: Readonly<QuestionPhaseProps>) {
  const round = game.rounds.find((entry) => entry.number === roundIndex)!;
  const revealed = round.questions.filter((item) => item.position < game.shown);
  const latest = revealed.at(-1);
  const latestNumber = revealed.length;
  const hasMore = game.shown < round.questions.length;
  const answeredCount = latest ? game.teams.filter((team) => answerOf(team.id, latest.id)).length : 0;
  const waitingTeams = latest ? game.teams.filter((team) => !answerOf(team.id, latest.id)) : [];
  const allTeamsAnswered = game.teams.length > 0 && answeredCount === game.teams.length;
  const remaining = useCountdown(game.secondsLeft, latest?.id ?? null);
  const isTimeUp = remaining === null || remaining === 0;
  const wait = isTimeUp || game.leaderboardShown ? "" : ` in ${remaining}s`;
  const stage = useAnswerReveal(latest?.id ?? null, game.leaderboardShown);
  const isRevealing = isPending || stage === "revealing";

  const onScreen = game.leaderboardShown
    ? stage === "revealed"
      ? `Question ${latestNumber}, with its answer`
      : "Drumroll…"
    : isTimeUp
      ? `Question ${latestNumber}: time’s up, answer hidden`
      : `Question ${latestNumber}, ${remaining}s left`;

  const status = game.leaderboardShown ? (
    `${answeredCount} of ${game.teams.length} teams answered.`
  ) : allTeamsAnswered ? (
    "Every team has answered."
  ) : (
    <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
      <span>
        {answeredCount} of {game.teams.length} teams have answered.
      </span>
      {waitingTeams.length > 0 && (
        <>
          <span>Waiting for</span>
          <ul aria-label="Teams still to answer" className="contents">
            {waitingTeams.map((team) => (
              <li key={team.id}>
                <TeamLabel team={team} className="font-bold text-ink-900" />
              </li>
            ))}
          </ul>
        </>
      )}
    </span>
  );

  const action = isRevealing ? (
    <Button disabled>
      <LoaderCircleIcon aria-hidden className="animate-spin" />
      Revealing the answer…
    </Button>
  ) : !game.leaderboardShown && (isTimeUp || allTeamsAnswered) ? (
    <Button onClick={() => run(() => showLeaderboard(game.id))}>{isTimeUp ? "Reveal the answer" : "Reveal the answer now"}</Button>
  ) : !game.leaderboardShown ? (
    <Button disabled>Reveal the answer{wait}</Button>
  ) : hasMore ? (
    <Button disabled={isPending} onClick={() => onStep("revealNext")}>
      Next question
    </Button>
  ) : (
    <Button disabled={isPending} onClick={() => onStep("endRound")}>
      End round and mark
    </Button>
  );

  return (
    <StepPanel label="Current question" onScreen={onScreen} status={status} action={action}>
      {latest && (
        <div className="grid grid-cols-[minmax(0,1fr)] gap-3">
          <div className="flex items-start gap-4 max-[480px]:flex-col max-[480px]:gap-2">
            <p className="min-w-0 flex-1 text-lg leading-snug">{latest.question.text}</p>
            {!game.leaderboardShown && (
              <div className="flex shrink-0 items-center gap-2">
                {!isTimeUp && (
                  <Button size="sm" variant="outline" disabled={isPending} onClick={() => run(() => addTime(game.id))}>
                    +15s
                  </Button>
                )}
                <CountdownRing remaining={remaining} total={game.questionSeconds} size="sm" />
              </div>
            )}
          </div>
          <CorrectAnswer className="text-[1.05rem]">{describeAnswer(latest.question)}</CorrectAnswer>
          {latest.question.type === "music" &&
            (latest.question.videoId ? (
              <MusicClipPlayer key={latest.id} videoId={latest.question.videoId} start={latest.question.start} duration={latest.question.duration} />
            ) : (
              <p className="flex items-start gap-2 rounded-md border border-ink-200 bg-ink-50 p-3 text-sm text-ink-900">
                <MusicIcon aria-hidden className="mt-0.5 size-4 shrink-0" />
                <span>
                  <b>Play the song now</b> from YouTube on your device, through the venue speakers. Keep YouTube off the venue screen: its title gives the answer away.
                </span>
              </p>
            ))}
        </div>
      )}
    </StepPanel>
  );
}
