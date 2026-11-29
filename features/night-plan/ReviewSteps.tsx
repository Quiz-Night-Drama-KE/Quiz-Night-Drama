"use client";

import { useEffect, useState, useTransition } from "react";
import {
  CheckCheckIcon,
  LoaderCircleIcon,
  SparklesIcon,
} from "@/components/icons";
import { Button } from "@/components/ui/button";
import {
  DialogDescription,
  DialogFooter,
  DialogTitle,
} from "@/components/ui/dialog";
import { Progress } from "@/components/ui/progress";
import {
  applyAiSuggestion,
  checkAnswersWithAi,
} from "@/features/ai/checkActions";
import { FormMessage } from "@/features/auth/FormMessage";
import { cn } from "@/lib/utils";
import { approveQuestions } from "./questionActions";
import { ReviewCard } from "./ReviewCard";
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

  if (!item) {
    return (
      <>
        <DialogTitle>
          {reviewedCount ? "All reviewed" : "Review questions"}
        </DialogTitle>
        {/* Opened right after AI filled a round, the window can arrive a moment before the new questions do. */}
        <DialogDescription>
          {reviewedCount
            ? "Every question has been approved or rejected."
            : "Loading the new questions…"}
        </DialogDescription>
        <DialogFooter>
          <Button onClick={onDone}>Done</Button>
        </DialogFooter>
      </>
    );
  }

  const { id, roundId } = item;
  const isChecking = checking.length > 0;
  const checkable = pending.filter((entry) => entry.question.type !== "info");
  return (
    <>
      <div className="grid gap-1">
        <DialogTitle>Review questions</DialogTitle>
        <DialogDescription>
          Question {index + 1} of {pending.length} to decide
          {topicOf(roundId) && `, ${topicOf(roundId)}`}
        </DialogDescription>
      </div>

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
              onClick={() => check(checkable.map((entry) => entry.id))}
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
            onClick={() => approve(pending.map((entry) => entry.id))}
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
            onClick={() => setPosition(entryIndex)}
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

