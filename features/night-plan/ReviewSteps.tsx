"use client";

import { useEffect, useState, useTransition } from "react";
import {
  applyAiSuggestion,
  checkAnswersWithAi,
} from "@/features/ai/checkActions";
import { DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { FormMessage } from "@/features/auth/FormMessage";
import { approveQuestions } from "./questionActions";
import { ReviewCard } from "./ReviewCard";
import { ReviewEmpty, ReviewProgress } from "./ReviewProgress";
import type { PlannedQuestion, PlannedRound } from "./queries";

type ReviewStepsProps = {
  nightId: string;
  pending: PlannedQuestion[];
  rounds: PlannedRound[];
  onDone: () => void;
};

/** The window's contents: progress, one question to decide, and Approve all. */
export function ReviewSteps({
  nightId,
  pending,
  rounds,
  onDone,
}: Readonly<ReviewStepsProps>) {
  const [position, setPosition] = useState(0);
  const [reviewedCount, setReviewedCount] = useState(0);
  // Only approvals count towards progress; a rejected question moves you on without counting.
  const [approvedCount, setApprovedCount] = useState(0);
  const [error, setError] = useState("");
  const [isPending, startTransition] = useTransition();
  const [checking, setChecking] = useState<string[]>([]);
  const total = pending.length + reviewedCount;
  const index = Math.min(position, Math.max(0, pending.length - 1));
  const item = pending[index];
  const topicOf = (roundId: string | null) =>
    rounds.find((round) => round.id === roundId)?.topic ?? "";

  // Each approved or rejected question leaves the list; the next one slides into its place.
  const [lastCount, setLastCount] = useState(pending.length);
  if (pending.length !== lastCount) {
    if (pending.length < lastCount)
      setReviewedCount((count) => count + (lastCount - pending.length));
    setLastCount(pending.length);
  }
  useEffect(() => {
    if (!pending.length && reviewedCount > 0) {
      const timer = setTimeout(onDone, 1200);
      return () => clearTimeout(timer);
    }
  }, [pending.length, reviewedCount, onDone]);

  const approve = (ids: string[]) =>
    startTransition(async () => {
      const result = await approveQuestions(nightId, ids);
      setError(result.error ?? "");
      if (!result.error) setApprovedCount((count) => count + ids.length);
    });
  const check = async (ids: string[]) => {
    setChecking(ids);
    setError("");
    const result = await checkAnswersWithAi(nightId, ids);
    setChecking([]);
    setError(result.error ?? "");
  };
  const applySuggestion = (questionId: string) =>
    startTransition(async () => {
      const result = await applyAiSuggestion(nightId, questionId);
      setError(result.error ?? "");
    });

  if (!item) return <ReviewEmpty hasReviewed={reviewedCount > 0} onDone={onDone} />;

  const { id, roundId } = item;
  return (
    <>
      <div className="grid gap-1">
        <DialogTitle>Review questions</DialogTitle>
        <DialogDescription>
          Question {index + 1} of {pending.length} to decide
          {topicOf(roundId) && `, ${topicOf(roundId)}`}
        </DialogDescription>
      </div>

      <ReviewProgress
        pending={pending}
        index={index}
        approvedCount={approvedCount}
        total={total}
        checking={checking}
        isPending={isPending}
        onCheck={check}
        onApprove={approve}
        onJump={setPosition}
      />

      <ReviewCard
        nightId={nightId}
        item={item}
        index={index}
        total={pending.length}
        topic={topicOf(roundId)}
        isPending={isPending}
        checking={checking.includes(id)}
        wasChecked={item.aiCheck?.by === "checker"}
        onCheck={() => check([id])}
        onApprove={() => approve([id])}
        onApplySuggestion={() => applySuggestion(id)}
        onMove={(step) => setPosition(index + step)}
      />
      <FormMessage>{error}</FormMessage>
    </>
  );
}

