"use client";

import {
  CheckIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  LoaderCircleIcon,
  SparklesIcon,
} from "@/components/icons";
import { Button } from "@/components/ui/button";
import { AiNote } from "@/features/ai/AiNote";
import { QuestionTypeChip } from "@/features/questions/questionTypes";
import { kindOfQuestion } from "@/lib/questions/kinds";
import { describeAnswer } from "@/lib/questions/storage";
import { RejectDialog } from "./RejectDialog";
import type { PlannedQuestion } from "./queries";

function checkLabel(isChecking: boolean, wasChecked: boolean): string {
  if (isChecking) return "Checking…";
  return wasChecked ? "Check again" : "Check with AI";
}

type ReviewCardProps = {
  nightId: string;
  item: PlannedQuestion;
  index: number;
  total: number;
  topic: string;
  isPending: boolean;
  /** Whether this exact question's AI check is running. */
  checking: boolean;
  /** Whether the AI already checked this question once. */
  wasChecked: boolean;
  onCheck: () => void;
  onApprove: () => void;
  onApplySuggestion: () => void;
  onMove: (step: number) => void;
};

/** One question waiting to be decided: its text, answer, any AI check, and Reject/Approve. */
export function ReviewCard({
  nightId,
  item,
  index,
  total,
  topic,
  isPending,
  checking,
  wasChecked,
  onCheck,
  onApprove,
  onApplySuggestion,
  onMove,
}: Readonly<ReviewCardProps>) {
  const { id, question, aiCheck } = item;
  return (
    <article
      aria-label={`Question ${index + 1} of ${total}`}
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
            onClick={() => onMove(-1)}
          >
            <ChevronLeftIcon aria-hidden />
          </Button>
          <Button
            variant="ghost"
            size="icon-sm"
            aria-label="Next question"
            disabled={index >= total - 1}
            onClick={() => onMove(1)}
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
                onClick={onApplySuggestion}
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
            disabled={checking}
            onClick={onCheck}
          >
            {checking ? (
              <LoaderCircleIcon aria-hidden className="animate-spin" />
            ) : (
              <SparklesIcon aria-hidden />
            )}
            {checkLabel(checking, wasChecked)}
          </Button>
        )}
        <RejectDialog
          nightId={nightId}
          questionId={id}
          questionText={question.text}
          topic={topic}
        />
        <Button size="sm" disabled={isPending} onClick={onApprove}>
          <CheckIcon aria-hidden />
          Approve
        </Button>
      </div>
    </article>
  );
}
