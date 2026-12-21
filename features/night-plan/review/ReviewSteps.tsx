"use client";

import { useEffect, useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { DialogDescription, DialogFooter, DialogTitle } from "@/components/ui/dialogs/dialog";
import { applyAiSuggestion } from "@/features/ai/checkActions";
import { FormMessage } from "@/features/auth/form/FormMessage";
import { approveQuestions } from "../questionActions";
import { ReviewCard } from "./ReviewCard";
import { ReviewEmpty } from "./ReviewProgress";
import type { PlannedQuestion, PlannedRound } from "../queries";

type ReviewStepsProps = {
  nightId: string;
  pending: PlannedQuestion[];
  rounds: PlannedRound[];
  onDone: () => void;
};

const plural = (count: number, word: string) => `${count} ${word}${count === 1 ? "" : "s"}`;

/**
 * The window's contents: one question at a time for the host to read (AI wrote them, so the review is
 * the host's), with "Leave out this question" on each. Approving is moving on: the footer approves every
 * question still here and adds them to the night.
 */
export function ReviewSteps({ nightId, pending, rounds, onDone }: Readonly<ReviewStepsProps>) {
  const [position, setPosition] = useState(0);
  const [reviewedCount, setReviewedCount] = useState(0);
  const [error, setError] = useState("");
  const [isPending, startTransition] = useTransition();
  const [isApproving, startApproving] = useTransition();
  const index = Math.min(position, Math.max(0, pending.length - 1));
  const item = pending[index];
  const topicOf = (roundId: string | null) => rounds.find((round) => round.id === roundId)?.topic ?? "";

  // Each rejected question leaves the list; the next one slides into its place.
  const [lastCount, setLastCount] = useState(pending.length);
  if (pending.length !== lastCount) {
    if (pending.length < lastCount) setReviewedCount((count) => count + (lastCount - pending.length));
    setLastCount(pending.length);
  }
  useEffect(() => {
    if (!pending.length && reviewedCount > 0) {
      const timer = setTimeout(onDone, 1200);
      return () => clearTimeout(timer);
    }
  }, [pending.length, reviewedCount, onDone]);

  const approveAll = () =>
    startApproving(async () => {
      const result = await approveQuestions(nightId, pending.map((entry) => entry.id));
      setError(result.error ?? "");
      if (!result.error) onDone();
    });
  const applySuggestion = (questionId: string) =>
    startTransition(async () => {
      const result = await applyAiSuggestion(nightId, questionId);
      setError(result.error ?? "");
    });

  const heading = (
    <div className="grid gap-1">
      <DialogTitle>Review questions</DialogTitle>
      {item && (
        <DialogDescription>
          {plural(pending.length, "question")} to review{topicOf(item.roundId) && `, ${topicOf(item.roundId)}`}
        </DialogDescription>
      )}
    </div>
  );

  if (!item) return <ReviewEmpty hasReviewed={reviewedCount > 0} onDone={onDone} />;

  return (
    <>
      {heading}
      <ReviewCard
        nightId={nightId}
        item={item}
        index={index}
        total={pending.length}
        topic={topicOf(item.roundId)}
        isPending={isPending}
        onApplySuggestion={() => applySuggestion(item.id)}
        onMove={(step) => setPosition(index + step)}
      />
      <FormMessage>{error}</FormMessage>
      <DialogFooter>
        <Button disabled={isApproving || isPending} onClick={approveAll}>
          {isApproving ? "Approving…" : `Approve and add ${plural(pending.length, "question")}`}
        </Button>
      </DialogFooter>
    </>
  );
}
