"use client";

import { CheckCheckIcon, LoaderCircleIcon, SparklesIcon } from "@/components/icons";
import { Button } from "@/components/ui/button";
import { DialogDescription, DialogFooter, DialogTitle } from "@/components/ui/dialog";
import { Progress } from "@/components/ui/progress";
import { cn } from "@/lib/utils";
import type { PlannedQuestion } from "./queries";

/** Shown when no question is left to decide. */
export function ReviewEmpty({ hasReviewed, onDone }: Readonly<{ hasReviewed: boolean; onDone: () => void }>) {
  return (
    <>
      <DialogTitle>{hasReviewed ? "All reviewed" : "Review questions"}</DialogTitle>
      {/* Opened right after AI filled a round, the window can arrive a moment before the new questions do. */}
      <DialogDescription>{hasReviewed ? "Every question has been approved or rejected." : "Loading the new questions…"}</DialogDescription>
      <DialogFooter>
        <Button onClick={onDone}>Done</Button>
      </DialogFooter>
    </>
  );
}

type ReviewProgressProps = {
  pending: PlannedQuestion[];
  index: number;
  approvedCount: number;
  total: number;
  checking: string[];
  isPending: boolean;
  onCheck: (ids: string[]) => void;
  onApprove: (ids: string[]) => void;
  onJump: (position: number) => void;
};

/** Approved count, the check-all and approve-all buttons, the progress bar and the jump-to-question dots. */
export function ReviewProgress({ pending, index, approvedCount, total, checking, isPending, onCheck, onApprove, onJump }: Readonly<ReviewProgressProps>) {
  const isChecking = checking.length > 0;
  const checkable = pending.filter((entry) => entry.question.type !== "info");
  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="font-extrabold">
          {approvedCount} of {total} approved
        </p>
        <span className="flex flex-wrap gap-2">
          {checkable.length > 0 && (
            <Button
              variant="outline"
              size="sm"
              disabled={isChecking}
              onClick={() => onCheck(checkable.map((entry) => entry.id))}
            >
              {checking.length > 1 ? (
                <LoaderCircleIcon aria-hidden className="animate-spin" />
              ) : (
                <SparklesIcon aria-hidden />
              )}
              {checking.length > 1 ? "Checking…" : "Check all with AI"}
            </Button>
          )}
          <Button
            variant="outline"
            size="sm"
            disabled={isPending}
            onClick={() => onApprove(pending.map((entry) => entry.id))}
          >
            <CheckCheckIcon aria-hidden />
            Approve all
          </Button>
        </span>
      </div>
      <Progress
        aria-label="Questions approved"
        value={approvedCount}
        max={Math.max(total, 1)}
      />
      <nav aria-label="Jump to a question" className="flex flex-wrap gap-1.5">
        {pending.map((entry, entryIndex) => (
          <Button
            key={entry.id}
            variant="ghost"
            size="icon-sm"
            aria-label={`Question ${entryIndex + 1}`}
            aria-current={entryIndex === index ? "true" : undefined}
            onClick={() => onJump(entryIndex)}
            className={cn(
              "size-8 rounded-full border-2 border-ink-200 bg-white text-xs text-ink-600 hover:bg-ink-50",
              entryIndex === index &&
                "border-indigo-700 shadow-[0_0_0_2px_var(--indigo-100)]",
            )}
          >
            {entryIndex + 1}
          </Button>
        ))}
      </nav>
    </>
  );
}
