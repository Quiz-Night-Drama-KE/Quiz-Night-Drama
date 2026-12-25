"use client";

import { useRef, useState } from "react";
import {
  ChevronDownIcon,
  EllipsisIcon,
  LibraryIcon,
  LoaderCircleIcon,
  PencilIcon,
  PlusIcon,
  SparklesIcon,
  Trash2Icon,
} from "@/components/icons";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/dialogs/confirm-dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/popovers/dropdown-menu";
import { EditRoundDialog } from "./EditRoundDialog";
import { BankDialog } from "@/features/question-bank/picker/BankDialog";
import { removeRound } from "../actions";
import type { AllowanceNote } from "@/lib/ai/allowance";
import type { PlannedRound } from "../queries";
import { plural } from "@/lib/format/plural";

type RoundActionsProps = {
  nightId: string;
  round: PlannedRound;
  roundNumber: number;
  /** Questions the round still has room for. */
  left: number;
  fillingRoundId: string | null;
  /** Today's AI allowance, when it's low or used up: said under "With AI". */
  aiNote?: AllowanceNote | null;
  onFillWithAi: () => void;
  onAddQuestion: () => void;
  /** The other rounds' topics, which an edit can't take. */
  otherTopics?: string[];
};

/** A round's buttons: Add questions (with AI, by hand, or from your library), or Add more questions once it's full; Edit and Remove behind ⋮. */
export function RoundActions({
  nightId,
  round,
  roundNumber,
  left,
  fillingRoundId,
  aiNote = null,
  onFillWithAi,
  onAddQuestion,
  otherTopics = [],
}: Readonly<RoundActionsProps>) {
  const have = round.questions.length;
  const isFilling = fillingRoundId === round.id;
  const [editOn, setEditOn] = useState<"all" | "count" | null>(null);
  const [isRemoving, setIsRemoving] = useState(false);
  const menuRef = useRef<HTMLButtonElement>(null);
  return (
    <div className="flex flex-wrap items-center gap-2 max-[640px]:w-full">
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
                {isFilling ? (
                  <LoaderCircleIcon aria-hidden className="animate-spin" />
                ) : (
                  <PlusIcon aria-hidden />
                )}
                {isFilling ? "Writing questions…" : "Add questions"}
                {!isFilling && <ChevronDownIcon aria-hidden />}
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-auto">
                <DropdownMenuItem
                  disabled={!!fillingRoundId || !!aiNote?.isUsedUp}
                  onClick={onFillWithAi}
                >
                  <SparklesIcon aria-hidden />
                  With AI
                </DropdownMenuItem>
                {aiNote && (
                  <p
                    className={`max-w-64 px-2 pb-1 text-xs ${aiNote.isUsedUp ? "text-danger" : "text-warning"}`}
                  >
                    {aiNote.text}
                  </p>
                )}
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
      {/* Full: a quiet way to make room, so the round can grow after its first fill. */}
      {left === 0 && (
        <Button size="sm" variant="outline" onClick={() => setEditOn("count")}>
          <PlusIcon aria-hidden />
          Add more questions
        </Button>
      )}
      <DropdownMenu>
        <DropdownMenuTrigger
          render={
            <Button
              ref={menuRef}
              variant="ghost"
              size="icon-sm"
              aria-label={`More actions for round ${roundNumber}`}
              className="max-[640px]:ms-auto"
            />
          }
        >
          <EllipsisIcon aria-hidden />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-auto">
          <DropdownMenuItem
            onClick={() => {
              menuRef.current?.focus();
              setEditOn("all");
            }}
          >
            <PencilIcon aria-hidden />
            Edit round
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem
            variant="destructive"
            onClick={() => {
              menuRef.current?.focus();
              setIsRemoving(true);
            }}
          >
            <Trash2Icon aria-hidden />
            Remove round
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
      <ConfirmDialog
        open={isRemoving}
        onOpenChange={setIsRemoving}
        title={`Remove round ${roundNumber}: ${round.topic}?`}
        description={`This deletes the round and its ${plural(have, "question")}. You can’t undo this.`}
        confirmLabel="Remove round"
        onConfirm={() => removeRound(nightId, round.id)}
      />
      <EditRoundDialog
        nightId={nightId}
        round={round}
        roundNumber={roundNumber}
        usedTopics={otherTopics}
        openOn={editOn}
        onClose={() => setEditOn(null)}
      />
    </div>
  );
}
