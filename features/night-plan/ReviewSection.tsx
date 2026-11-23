"use client";

import {
  CheckCheckIcon,
  CheckIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  LoaderCircleIcon,
  SparklesIcon,
} from "@/components/icons";
import { useEffect, useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogTitle,
} from "@/components/ui/dialog";
import { Notice } from "@/components/ui/notice";
import { Progress } from "@/components/ui/progress";
import {
  applyAiSuggestion,
  checkAnswersWithAi,
} from "@/features/ai/checkActions";
import { AiNote } from "@/features/ai/AiNote";
import { FormMessage } from "@/features/auth/FormMessage";
import { QuestionTypeChip } from "@/features/questions/questionTypes";
import { kindOfQuestion } from "@/lib/questions/kinds";
import { describeAnswer } from "@/lib/questions/storage";
import { cn } from "@/lib/utils";
import { approveQuestions } from "./questionActions";
import { RejectDialog } from "./RejectDialog";
import type { PlannedQuestion, PlannedRound } from "./queries";
import { useReviewRequest } from "./reviewRequest";

function checkLabel(isChecking: boolean, wasChecked: boolean): string {
  if (isChecking) return "Checking…";
  return wasChecked ? "Check again" : "Check with AI";
}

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
        <Notice
          tone="warning"
          className="mt-6"
          title={`${outsideRounds.length} question${outsideRounds.length === 1 ? "" : "s"} to review`}
          action={
            <Button
              size="sm"
              onClick={() => {
                setScope(null);
                setIsOpen(true);
              }}
            >
              Review
            </Button>
          }
        >
          These aren’t in a round yet. Approve them before the night can go
          live.
        </Notice>
      )}
      <Dialog open={isOpen} onOpenChange={setIsOpen}>
        <DialogContent className="min-[860px]:w-[min(680px,calc(100vw-1.5rem))]">
          <ReviewSteps
            nightId={nightId}
            pending={shown}
            rounds={rounds}
            onDone={() => setIsOpen(false)}
          />
        </DialogContent>
      </Dialog>
    </>
  );
}

/** The window's contents: progress, one question to decide, and Approve all. */
function ReviewSteps({
  nightId,
  pending,
  rounds,
  onDone,
}: Readonly<ReviewSectionProps & { onDone: () => void }>) {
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

  const { id, roundId, question, aiCheck } = item;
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

      <article
        aria-label={`Question ${index + 1} of ${pending.length}`}
        className="grid gap-2.5 rounded-md border border-ink-200 bg-white px-4 py-4"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <QuestionTypeChip type={question.type} kind={kindOfQuestion(question)} />
          <span className="flex items-center gap-1">
            <Button
              variant="ghost"
              size="icon-sm"
              aria-label="Previous question"
              disabled={index === 0}
              onClick={() => setPosition(index - 1)}
            >
              <ChevronLeftIcon aria-hidden />
            </Button>
            <Button
              variant="ghost"
              size="icon-sm"
              aria-label="Next question"
              disabled={index >= pending.length - 1}
              onClick={() => setPosition(index + 1)}
            >
              <ChevronRightIcon aria-hidden />
            </Button>
          </span>
        </div>
        <p className="text-lg font-bold">{question.text}</p>
        {(question.type === "button" || question.type === "checkbox") && (
          <p className="text-sm text-ink-600">
            Options: {question.options.join(", ")}
          </p>
        )}
        {question.type !== "info" && (
          <p className="text-[0.92rem]">
            Answer: <b className="text-success">{describeAnswer(question)}</b>
          </p>
        )}
        {aiCheck && (
          <AiNote check={aiCheck}>
            {aiCheck.verdict === "wrong" &&
              aiCheck.suggest &&
              !aiCheck.applied && (
                <Button
                  variant="link"
                  size="sm"
                  className="justify-self-start"
                  disabled={isPending}
                  onClick={() => applySuggestion(id)}
                >
                  Use “{aiCheck.suggest}”
                </Button>
              )}
          </AiNote>
        )}
        <div className="flex flex-wrap items-center justify-end gap-2 border-t border-ink-200 pt-3">
          {question.type !== "info" && (
            <Button
              variant="outline"
              size="sm"
              className="mr-auto"
              disabled={isChecking}
              onClick={() => check([id])}
            >
              {checking.includes(id) ? (
                <LoaderCircleIcon aria-hidden className="animate-spin" />
              ) : (
                <SparklesIcon aria-hidden />
              )}
              {checkLabel(checking.includes(id), aiCheck?.by === "checker")}
            </Button>
          )}
          <RejectDialog
            nightId={nightId}
            questionId={id}
            questionText={question.text}
            topic={topicOf(roundId)}
          />
          <Button size="sm" disabled={isPending} onClick={() => approve([id])}>
            <CheckIcon aria-hidden />
            Approve
          </Button>
        </div>
      </article>
      <FormMessage>{error}</FormMessage>
    </>
  );
}
