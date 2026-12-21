"use client";

import { useState, useTransition } from "react";
import { CheckIcon, PencilIcon } from "@/components/icons";
import { Button } from "@/components/ui/button";
import { Notice } from "@/components/ui/feedback/notice";
import { applyTimelessRewrite, keepDatedQuestion } from "../questionActions";
import type { PlannedQuestion } from "../queries";

type OutOfDate = NonNullable<
  NonNullable<PlannedQuestion["aiCheck"]>["outOfDate"]
>;

/** A reused question AI thinks may be out of date: why, and Keep / Use suggested rewording / Edit. */
export function OutOfDateReview({
  nightId,
  questionId,
  questionNumber,
  outOfDate,
  onEdit,
}: Readonly<{
  nightId: string;
  questionId: string;
  questionNumber: number;
  outOfDate: OutOfDate;
  onEdit: () => void;
}>) {
  const [error, setError] = useState("");
  const [isSaving, startSaving] = useTransition();
  const run = (action: typeof keepDatedQuestion) =>
    startSaving(async () => {
      const result = await action(nightId, questionId);
      setError(result.error ?? "");
    });
  const { rewrite } = outOfDate;
  return (
    <div role="group" aria-label={`Question ${questionNumber} may be out of date`} className="ml-7">
    <Notice tone="warning" className="text-sm">
      <p>
        <b>Why it may be out of date:</b> {outOfDate.reason}
      </p>
      {rewrite && (
        <p>
          Suggested: <b>{rewrite.question}</b>
          {rewrite.answer && <> — {rewrite.answer}</>}
        </p>
      )}
      <div className="flex flex-wrap gap-2">
        <Button
          size="sm"
          disabled={isSaving}
          onClick={() => run(keepDatedQuestion)}
          aria-label={`Keep question ${questionNumber} as it is`}
        >
          <CheckIcon aria-hidden />
          Keep
        </Button>
        {rewrite && (
          <Button
            size="sm"
            variant="outline"
            disabled={isSaving}
            onClick={() => run(applyTimelessRewrite)}
            aria-label={`Use suggested rewording for question ${questionNumber}`}
          >
            Use suggested rewording
          </Button>
        )}
        <Button
          size="sm"
          variant="outline"
          disabled={isSaving}
          onClick={onEdit}
          aria-label={`Edit question ${questionNumber}`}
        >
          <PencilIcon aria-hidden />
          Edit
        </Button>
      </div>
      {error && (
        <p role="alert" className="font-bold text-danger">
          {error}
        </p>
      )}
    </Notice>
    </div>
  );
}
