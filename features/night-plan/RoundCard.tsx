"use client";

import { LoaderCircleIcon, PlusIcon, SparklesIcon, Trash2Icon } from "@/components/icons";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { Progress } from "@/components/ui/progress";
import { FormMessage } from "@/features/auth/FormMessage";
import { BankDialog } from "@/features/question-bank/BankDialog";
import { removeRound } from "./actions";
import type { PlannedQuestion, PlannedRound } from "./queries";
import { RoundQuestions } from "./RoundQuestions";

export type AiFillMessage = { roundId: string; text: string; isError: boolean };

type RoundCardProps = {
  nightId: string;
  round: PlannedRound;
  roundHandle: React.ReactNode;
  roundNumber: number;
  fillingRoundId: string | null;
  aiMessage: AiFillMessage | null;
  onFillWithAi: () => void;
  onAddQuestion: () => void;
  onEditQuestion: (item: PlannedQuestion) => void;
};

/** One round: progress towards its planned count, AI fill, add question and its question list. */
export function RoundCard({
  nightId,
  round,
  roundHandle,
  roundNumber,
  fillingRoundId,
  aiMessage,
  onFillWithAi,
  onAddQuestion,
  onEditQuestion,
}: Readonly<RoundCardProps>) {
  const have = round.questions.length;
  const left = Math.max(0, round.plannedCount - have);
  return (
    <div className="rounded-md border border-ink-200 bg-white">
      <div className="flex flex-wrap items-center gap-3 py-3 pr-4 pl-2">
        {roundHandle}
        <span
          aria-hidden
          className="grid size-8 shrink-0 place-items-center rounded-full bg-pink-500 font-extrabold text-indigo-700 shadow-[0_0_0_2px_var(--white),0_0_0_3.5px_var(--indigo-700)]"
        >
          {roundNumber}
        </span>
        <div className="min-w-0 flex-1">
          <h3 className="font-bold">
            <span className="sr-only">Round {roundNumber}: </span>
            {round.topic}
          </h3>
          <p className="text-sm text-ink-600">
            {have} of {round.plannedCount} question
            {round.plannedCount === 1 ? "" : "s"}
            {left ? "" : " (complete)"}
          </p>
          {left > 0 && (
            <Progress
              aria-label={`Round ${roundNumber} questions`}
              value={round.questions.length}
              max={round.plannedCount}
              className="mt-1.5 max-w-55 **:data-[slot=progress-indicator]:bg-mint-400 **:data-[slot=progress-track]:h-1.5"
            />
          )}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {left > 0 &&
            (fillingRoundId === round.id ? (
              <span role="status" className="flex items-center gap-1.5 text-sm text-ink-600">
                <LoaderCircleIcon aria-hidden className="size-4 animate-spin" />
                Writing questions…
              </span>
            ) : (
              <Button variant="link" size="sm" disabled={!!fillingRoundId} onClick={onFillWithAi}>
                <SparklesIcon aria-hidden />
                Fill the remaining {left} with AI
              </Button>
            ))}
          {left > 0 && <BankDialog nightId={nightId} roundId={round.id} topic={round.topic} room={left} disabled={fillingRoundId === round.id} />}
          {left > 0 && (
            <Button size="sm" disabled={fillingRoundId === round.id} onClick={onAddQuestion}>
              <PlusIcon aria-hidden />
              Add question
            </Button>
          )}
          <ConfirmDialog
            trigger={
              <Button variant="ghost" size="icon-sm" aria-label={`Remove round ${roundNumber}`} title="Remove round">
                <Trash2Icon aria-hidden />
              </Button>
            }
            title={`Remove round ${roundNumber}: ${round.topic}?`}
            description={`This deletes the round and its ${have} question${have === 1 ? "" : "s"}. You can’t undo this.`}
            confirmLabel="Remove round"
            onConfirm={() => removeRound(nightId, round.id)}
          />
        </div>
      </div>
      {aiMessage?.roundId === round.id && (
        <div className="px-4 pb-3">
          {aiMessage.isError ? (
            <FormMessage>{aiMessage.text}</FormMessage>
          ) : (
            <p role="status" className="rounded-md bg-success-bg px-3.5 py-2 text-[0.92rem] text-success">
              {aiMessage.text}
            </p>
          )}
        </div>
      )}
      {have > 0 && <RoundQuestions nightId={nightId} round={round} onEdit={onEditQuestion} />}
    </div>
  );
}
