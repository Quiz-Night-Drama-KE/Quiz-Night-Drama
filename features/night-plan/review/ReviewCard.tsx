"use client";

import {
  ChevronLeftIcon,
  ChevronRightIcon,
} from "@/components/icons";
import { Button } from "@/components/ui/button";
import { AiNote } from "@/features/ai/AiNote";
import { QuestionTypeChip } from "@/features/questions/questionTypes";
import { kindOfQuestion } from "@/lib/questions/kinds";
import { describeAnswer } from "@/lib/questions/storage";
import { RejectDialog } from "./RejectDialog";
import type { PlannedQuestion } from "../queries";

type ReviewCardProps = {
  nightId: string;
  item: PlannedQuestion;
  index: number;
  total: number;
  topic: string;
  isPending: boolean;
  onApplySuggestion: () => void;
  onMove: (step: number) => void;
};

/** One question waiting to be decided: its text, answer and any AI check. Approving is moving on, so only "Leave out this question" is here. */
export function ReviewCard({
  nightId,
  item,
  index,
  total,
  topic,
  isPending,
  onApplySuggestion,
  onMove,
}: Readonly<ReviewCardProps>) {
  const { id, question, aiCheck } = item;
  return (
    <article
      aria-label={`Question ${index + 1} of ${total}`}
      className="grid gap-3 rounded-lg bg-ink-50 p-4"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="flex flex-wrap items-center gap-1.5">
          <span className="text-sm font-bold text-ink-600 tabular-nums">
            Question {index + 1} of {total}
          </span>
          <QuestionTypeChip type={question.type} kind={kindOfQuestion(question)} />
        </span>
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
      <p className="text-lg leading-snug font-bold text-pretty">{question.text}</p>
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
        <RejectDialog
          nightId={nightId}
          questionId={id}
          questionText={question.text}
          topic={topic}
        />
      </div>
    </article>
  );
}
