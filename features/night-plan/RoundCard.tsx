"use client";

import {
  LoaderCircleIcon,
  PlusIcon,
  SparklesIcon,
  Trash2Icon,
} from "@/components/icons";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { Notice } from "@/components/ui/notice";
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

/** One round: progress towards its planned count, picking from the database first (AI fills the gaps), add question and its question list. */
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
  const justFilled = aiMessage?.roundId === round.id && !aiMessage.isError;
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
              className="mt-1.5 max-w-55 **:data-[slot=progress-track]:h-1.5"
            />
          )}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {left > 0 && (
            <BankDialog
              nightId={nightId}
              roundId={round.id}
              topic={round.topic}
              room={left}
              disabled={fillingRoundId === round.id}
            />
          )}
          {left > 0 && (
            // Stays an outline button while AI writes, with a spinner and the progress in its label.
            <Button
              variant="outline"
              size="sm"
              disabled={!!fillingRoundId}
              aria-busy={fillingRoundId === round.id}
              onClick={onFillWithAi}
            >
              {fillingRoundId === round.id ? (
                <LoaderCircleIcon aria-hidden className="animate-spin" />
              ) : (
                <SparklesIcon aria-hidden />
              )}
              {fillingRoundId === round.id
                ? "Writing questions…"
                : "Autofill with AI"}
            </Button>
          )}
          {left > 0 && (
            <Button
              size="sm"
              disabled={fillingRoundId === round.id}
              onClick={onAddQuestion}
            >
              <PlusIcon aria-hidden />
              Add question
            </Button>
          )}
          <ConfirmDialog
            trigger={
              <Button
                variant="ghost"
                size="icon-sm"
                aria-label={`Remove round ${roundNumber}`}
                title="Remove round"
              >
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
            <Notice tone="success" role="status">
              {aiMessage.text}
            </Notice>
          )}
        </div>
      )}
      {have > 0 && (
        // Opens itself once AI has added questions, so they're right there to check.
        <RoundQuestions
          key={justFilled ? "filled" : "list"}
          nightId={nightId}
          round={round}
          onEdit={onEditQuestion}
          defaultOpen={justFilled}
        />
      )}
    </div>
  );
}
