"use client";

import { CheckCheckIcon, CheckIcon, LoaderCircleIcon, SparklesIcon } from "@/components/icons";
import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { Chip } from "@/components/ui/badge";
import { applyAiSuggestion, checkAnswersWithAi } from "@/features/ai/checkActions";
import { AiNote } from "@/features/ai/AiNote";
import { FormMessage } from "@/features/auth/FormMessage";
import { QuestionTypeChip } from "@/features/questions/questionTypes";
import { describeAnswer } from "@/lib/questions/storage";
import { approveQuestions } from "./questionActions";
import { RejectDialog } from "./RejectDialog";
import type { PlannedQuestion, PlannedRound } from "./queries";

function checkLabel(isChecking: boolean, wasChecked: boolean): string {
  if (isChecking) return "Checking…";
  return wasChecked ? "Check again" : "Check with AI";
}

type ReviewSectionProps = { nightId: string; pending: PlannedQuestion[]; rounds: PlannedRound[] };

/** AI-written and imported questions wait here until the host approves them. */
export function ReviewSection({ nightId, pending, rounds }: Readonly<ReviewSectionProps>) {
  const [error, setError] = useState("");
  const [isPending, startTransition] = useTransition();
  const [checking, setChecking] = useState<string[]>([]);
  if (!pending.length) return null;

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
  const checkable = pending.filter((item) => item.question.type !== "info");
  const isChecking = checking.length > 0;

  const approve = (ids: string[]) =>
    startTransition(async () => {
      const result = await approveQuestions(nightId, ids);
      setError(result.error ?? "");
    });
  const topicOf = (roundId: string | null) => rounds.find((round) => round.id === roundId)?.topic ?? "";

  return (
    <section aria-labelledby="review-heading" className="mt-6 grid gap-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 id="review-heading" className="flex items-center gap-2 font-display text-xl font-extrabold">
          To review <Chip variant="warning">{pending.length}</Chip>
        </h2>
        <div className="flex flex-wrap gap-4">
          {checkable.length > 0 && (
            <Button variant="outline" size="sm" disabled={isChecking} onClick={() => check(checkable.map((item) => item.id))}>
              {checking.length > 1 ? <LoaderCircleIcon aria-hidden className="animate-spin" /> : <SparklesIcon aria-hidden />}
              {checking.length > 1 ? "Checking…" : "Check all with AI"}
            </Button>
          )}
          <Button variant="outline" size="sm" disabled={isPending} onClick={() => approve(pending.map((item) => item.id))}>
            <CheckCheckIcon aria-hidden />
            Approve all
          </Button>
        </div>
      </div>
      <FormMessage>{error}</FormMessage>
      <ul className="grid gap-2.5">
        {pending.map(({ id, roundId, question, aiCheck }) => (
          <li key={id} className="grid gap-2 rounded-md border border-ink-200 bg-white px-4 py-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <QuestionTypeChip type={question.type} />
              <span className="text-sm text-ink-600">{topicOf(roundId)}</span>
            </div>
            <p className="font-bold">{question.text}</p>
            {(question.type === "button" || question.type === "checkbox") && (
              <p className="text-sm text-ink-600">Options: {question.options.join(", ")}</p>
            )}
            {question.type !== "info" && (
              <p className="text-[0.92rem]">
                Answer: <b className="text-success">{describeAnswer(question)}</b>
              </p>
            )}
            {aiCheck && (
              <AiNote check={aiCheck}>
                {aiCheck.verdict === "wrong" && aiCheck.suggest && !aiCheck.applied && (
                  <Button variant="link" size="sm" className="justify-self-start" disabled={isPending} onClick={() => applySuggestion(id)}>
                    Use “{aiCheck.suggest}”
                  </Button>
                )}
              </AiNote>
            )}
            <div className="flex flex-wrap items-center justify-end gap-2">
              {question.type !== "info" && (
                <Button variant="outline" size="sm" className="mr-auto" disabled={isChecking} onClick={() => check([id])}>
                  {checking.includes(id) ? <LoaderCircleIcon aria-hidden className="animate-spin" /> : <SparklesIcon aria-hidden />}
                  {checkLabel(checking.includes(id), aiCheck?.by === "checker")}
                </Button>
              )}
              <RejectDialog nightId={nightId} questionId={id} questionText={question.text} topic={topicOf(roundId)} />
              <Button size="sm" disabled={isPending} onClick={() => approve([id])}>
                <CheckIcon aria-hidden />
                Approve
              </Button>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
