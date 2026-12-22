"use client";

import { Chip } from "@/components/ui/feedback/badge";
import { isMarkedCorrect, pointsFor } from "@/lib/live/scoring";
import { setMark, setPoints } from "../actions";
import { answerText, type RunAction } from "../host/hostHelpers";
import { MarkToggle } from "./MarkToggle";
import { TeamLabel } from "../host/TeamLabel";
import { PointsToggle } from "./PointsToggle";
import type { GameAnswer } from "../queries";

type TeamMarkRowProps = {
  gameId: string;
  team: { id: string; name: string; avatar?: number; colour?: number };
  questionId: string;
  answer: GameAnswer | undefined;
  /** What the question is worth: more than 1 shows a points choice instead of right/wrong. */
  maxPoints?: number;
  isPending: boolean;
  run: RunAction;
};

/** One team's answer to a marked question, with its mark. */
export function TeamMarkRow({ gameId, team, questionId, answer, maxPoints = 1, isPending, run }: Readonly<TeamMarkRowProps>) {
  const isRight = isMarkedCorrect(answer);
  const changeMark = (nextIsRight: boolean) => run(() => setMark(gameId, team.id, questionId, nextIsRight));
  return (
    <div className="flex items-center justify-between gap-2 text-[0.92rem]">
      <span className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1">
        <TeamLabel team={team} className="font-bold" />
        <i>{answerText(answer?.payload)}</i>
        {answer?.isCloseMatch && <Chip variant="warning">close match</Chip>}
      </span>
      {maxPoints > 1 ? (
        <PointsToggle
          teamName={team.name}
          points={answer ? pointsFor({ ...answer, maxPoints }) : 0}
          maxPoints={maxPoints}
          disabled={isPending}
          onChange={(points) => run(() => setPoints(gameId, team.id, questionId, points, maxPoints))}
        />
      ) : (
        <MarkToggle teamName={team.name} isRight={isRight} disabled={isPending} onChange={changeMark} />
      )}
    </div>
  );
}
