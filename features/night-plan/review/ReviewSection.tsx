"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogTitle,
} from "@/components/ui/dialogs/dialog";
import { FillRunning } from "./FillRunning";
import { useFillProgress } from "./fillProgress";
import { WarningIcon } from "@/components/icons";
import { ReviewSteps } from "./ReviewSteps";
import type { PlannedQuestion, PlannedRound } from "../queries";
import { useReviewRequest } from "./reviewRequest";
import { plural } from "@/lib/format/plural";

type ReviewSectionProps = {
  nightId: string;
  pending: PlannedQuestion[];
  rounds: PlannedRound[];
};

/**
 * AI-written and imported questions wait for the host's approval. Each round shows how many of its
 * questions are waiting, with a Review button; the review happens in this window, one question at a
 * time, like approving an import. It opens by itself on a round right after AI fills it.
 */
export function ReviewSection({
  nightId,
  pending,
  rounds,
}: Readonly<ReviewSectionProps>) {
  const [isOpen, setIsOpen] = useState(false);
  // Which round's questions the window is on; null for every question waiting.
  const [scope, setScope] = useState<string | null>(null);
  const request = useReviewRequest();
  // While AI writes, the window shows what it's doing; closing it only hides that fill's progress.
  const fill = useFillProgress();
  const [hiddenFill, setHiddenFill] = useState<number | null>(null);
  const showFill = !!fill && fill.id !== hiddenFill;
  const [seenRequest, setSeenRequest] = useState(request.id);
  // A round asked for review (its Review button, or AI just filled it): open on that round.
  if (request.id !== seenRequest) {
    setSeenRequest(request.id);
    setScope(request.roundId);
    setIsOpen(true);
  }
  const shown = scope
    ? pending.filter((item) => item.roundId === scope)
    : pending;
  // Questions in no round (rare) have no round to show their count, so they keep a line here.
  const outsideRounds = pending.filter(
    (item) =>
      !item.roundId || !rounds.some((round) => round.id === item.roundId),
  );

  return (
    <>
      {outsideRounds.length > 0 && (
        <div className="mt-6 flex flex-wrap items-center justify-between gap-x-3 gap-y-2">
          <p className="flex flex-wrap items-center gap-x-1.5 text-sm">
            <WarningIcon aria-hidden className="size-4 shrink-0 text-warning" />
            <b>{`${plural(outsideRounds.length, "question")} to review`}</b>
            <span className="text-ink-600">These aren’t in a round yet. Approve them before the night can go live.</span>
          </p>
          <Button
            size="sm"
            onClick={() => {
              setScope(null);
              setIsOpen(true);
            }}
          >
            Review
          </Button>
        </div>
      )}
      <Dialog
        open={isOpen || showFill}
        onOpenChange={(open) => {
          if (open) return;
          if (fill) setHiddenFill(fill.id);
          setIsOpen(false);
        }}
      >
        <DialogContent className="min-[860px]:w-[min(680px,calc(100vw-1.5rem))]">
          {showFill ? (
            <>
              <DialogTitle className="sr-only">Writing questions with AI</DialogTitle>
              <FillRunning progress={fill} />
            </>
          ) : (
            <ReviewSteps
              nightId={nightId}
              pending={shown}
              rounds={rounds}
              onDone={() => setIsOpen(false)}
            />
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}
