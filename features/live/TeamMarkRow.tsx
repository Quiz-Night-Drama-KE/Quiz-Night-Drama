"use client";

import { Chip } from "@/components/ui/badge";
import { isMarkedCorrect } from "@/lib/live/scoring";
import { setMark } from "./actions";
import { answerText, type RunAction } from "./hostHelpers";
import { MarkToggle } from "./MarkToggle";
import type { GameAnswer } from "./queries";

type TeamMarkRowProps = {
  gameId: string;
  team: { id: string; name: string };
  questionId: string;
  answer: GameAnswer | undefined;
  isPending: boolean;
  run: RunAction;
};

/** One team's answer to a marked question, with its mark. */
export function TeamMarkRow({ gameId, team, questionId, answer, isPending, run }: Readonly<TeamMarkRowProps>) {
  const isRight = isMarkedCorrect(answer);
  const changeMark = (nextIsRight: boolean) => run(() => setMark(gameId, team.id, questionId, nextIsRight));
  return (
    <div className="flex items-center justify-between gap-2 text-[0.92rem]">
      <span>
        {team.name}: <i>{answerText(answer?.payload)}</i> {answer?.isCloseMatch && <Chip variant="warning">close match</Chip>}
      </span>
      <MarkToggle teamName={team.name} isRight={isRight} disabled={isPending} onChange={changeMark} />
    </div>
  );
}
