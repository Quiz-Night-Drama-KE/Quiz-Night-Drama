"use client";

import { ChevronDownIcon, LibraryIcon, LoaderCircleIcon, PencilIcon, PlusIcon, SparklesIcon, Trash2Icon } from "@/components/icons";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/dialogs/confirm-dialog";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/popovers/dropdown-menu";
import { BankDialog } from "@/features/question-bank/picker/BankDialog";
import { removeRound } from "../actions";
import type { PlannedRound } from "../queries";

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

/** A round's buttons: Add questions (with AI, by hand, or from your library) and remove the round. */
export function RoundActions({ nightId, round, roundNumber, left, fillingRoundId, onFillWithAi, onAddQuestion }: Readonly<RoundActionsProps>) {
  const have = round.questions.length;
  const isFilling = fillingRoundId === round.id;
  return (
    <div className="flex flex-wrap items-center gap-2">
      {/* One way in: Add questions, then how. While AI writes, the button shows its progress. */}
      {left > 0 && (
        <BankDialog
          nightId={nightId}
          roundId={round.id}
          topic={round.topic}
          room={left}
          renderTrigger={(openLibrary) => (
            <DropdownMenu>
              <DropdownMenuTrigger
                render={<Button size="sm" aria-busy={isFilling} />}
                disabled={isFilling}
              >
                {isFilling ? <LoaderCircleIcon aria-hidden className="animate-spin" /> : <PlusIcon aria-hidden />}
                {isFilling ? "Writing questions…" : "Add questions"}
                {!isFilling && <ChevronDownIcon aria-hidden />}
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-auto">
                <DropdownMenuItem disabled={!!fillingRoundId} onClick={onFillWithAi}>
                  <SparklesIcon aria-hidden />
                  With AI
                </DropdownMenuItem>
                <DropdownMenuItem onClick={onAddQuestion}>
                  <PencilIcon aria-hidden />
                  Create myself
                </DropdownMenuItem>
                <DropdownMenuItem onClick={openLibrary}>
                  <LibraryIcon aria-hidden />
                  Pick from your library
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          )}
        />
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
