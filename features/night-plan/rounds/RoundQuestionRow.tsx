"use client";

import { Trash2Icon } from "@/components/icons";
import { Button } from "@/components/ui/button";
import { Chip } from "@/components/ui/feedback/badge";
import { ConfirmDialog } from "@/components/ui/dialogs/confirm-dialog";
import { QuestionTypeChip } from "@/features/questions/questionTypes";
import { kindOfQuestion } from "@/lib/questions/kinds";
import { describeAnswer } from "@/lib/questions/storage";
import { OutOfDateReview } from "../review/OutOfDateReview";
import { deleteQuestion } from "../questionActions";
import type { PlannedQuestion } from "../queries";

type RoundQuestionRowProps = {
  nightId: string;
  item: PlannedQuestion;
  handle: React.ReactNode;
  questionNumber: number;
  onEdit: () => void;
};

/** Shown on hover or focus with a mouse; always visible on touch screens. */
const REVEAL =
  "pointer-fine:opacity-0 pointer-fine:transition-opacity pointer-fine:group-hover/row:opacity-100 pointer-fine:group-focus-within/row:opacity-100";

/** One question in a round's list. The question opens the editor; drag and delete appear on hover. */
export function RoundQuestionRow({
  nightId,
  item,
  handle,
  questionNumber,
  onEdit,
}: Readonly<RoundQuestionRowProps>) {
  const { id, status, question, aiCheck } = item;
  const outOfDate = status === "pending" ? (item.outOfDate ?? aiCheck?.outOfDate) : undefined;
  const answer = question.type === "info" ? "" : describeAnswer(question);
  return (
    <div className="grid gap-1 py-2.5 pr-2 pl-1">
      <div className="group/row flex items-start gap-1 sm:gap-2">
        <span className={REVEAL}>{handle}</span>
        <button
          type="button"
          onClick={onEdit}
          aria-label={`Edit question ${questionNumber}: ${question.text}`}
          className="flex min-w-0 flex-1 cursor-pointer gap-3 rounded-sm py-1.5 text-left outline-none hover:[&_.question-text]:text-indigo-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-(--color-focus-ring)"
        >
          <span
            aria-hidden
            className="w-5 shrink-0 pt-px text-right text-sm font-bold text-ink-400 tabular-nums"
          >
            {questionNumber}
          </span>
          <span className="grid min-w-0 gap-1.5">
            <span className="question-text font-semibold text-ink-900 transition-colors">
              {question.text}
            </span>
            <span className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-ink-600">
              <QuestionTypeChip type={question.type} kind={kindOfQuestion(question)} />
              {answer && <span className="min-w-0">{answer}</span>}
              {status === "pending" && !outOfDate && (
                <Chip variant="warning">To review</Chip>
              )}
              {outOfDate && <Chip variant="warning">May be out of date</Chip>}
            </span>
          </span>
        </button>
        <span className={REVEAL}>
          <ConfirmDialog
            trigger={
              <Button
                variant="ghost"
                size="icon-sm"
                aria-label={`Delete question ${questionNumber}`}
                title="Delete question"
                className="mt-1"
              >
                <Trash2Icon aria-hidden />
              </Button>
            }
            title="Delete this question?"
            description={`“${question.text}” will be removed from this quiz night. You can’t undo this.`}
            confirmLabel="Delete question"
            onConfirm={() => deleteQuestion(nightId, id)}
          />
        </span>
      </div>
      {outOfDate && (
        <OutOfDateReview
          nightId={nightId}
          questionId={id}
          questionNumber={questionNumber}
          outOfDate={outOfDate}
          onEdit={onEdit}
        />
      )}
    </div>
  );
}
