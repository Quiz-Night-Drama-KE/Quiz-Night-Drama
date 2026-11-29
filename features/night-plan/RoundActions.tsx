"use client";

import { LoaderCircleIcon, PlusIcon, SparklesIcon, Trash2Icon } from "@/components/icons";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { BankDialog } from "@/features/question-bank/BankDialog";
import { removeRound } from "./actions";
import type { PlannedRound } from "./queries";

type RoundActionsProps = {
  nightId: string;
  round: PlannedRound;
  roundNumber: number;
  /** Questions the round still has room for. */
  left: number;
  fillingRoundId: string | null;
  onFillWithAi: () => void;
  onAddQuestion: () => void;
};

/** A round's buttons: pick from the database, autofill with AI, add a question, remove the round. */
export function RoundActions({ nightId, round, roundNumber, left, fillingRoundId, onFillWithAi, onAddQuestion }: Readonly<RoundActionsProps>) {
  const have = round.questions.length;
  return (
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
  );
}
