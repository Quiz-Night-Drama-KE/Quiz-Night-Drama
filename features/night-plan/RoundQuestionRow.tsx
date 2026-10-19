"use client";

import { PencilIcon, Trash2Icon } from "@/components/icons";
import { Button } from "@/components/ui/button";
import { Chip } from "@/components/ui/badge";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { QuestionTypeChip } from "@/features/questions/questionTypes";
import { describeAnswer } from "@/lib/questions/storage";
import { deleteQuestion } from "./questionActions";
import type { PlannedQuestion } from "./queries";

type RoundQuestionRowProps = {
  nightId: string;
  item: PlannedQuestion;
  handle: React.ReactNode;
  questionNumber: number;
  onEdit: () => void;
};

/** One question in a round's list, with edit and delete. */
export function RoundQuestionRow({ nightId, item, handle, questionNumber, onEdit }: Readonly<RoundQuestionRowProps>) {
  const { id, status, question } = item;
  return (
    <div className="flex items-center gap-2 rounded-sm bg-white py-1 pr-2">
      {handle}
      <span aria-hidden className="w-6 shrink-0 text-right text-sm font-bold text-ink-600 tabular-nums">
        {questionNumber}.
      </span>
      <div className="min-w-0 flex-1">
        <b className="block">
          <span className="sr-only">Question {questionNumber}: </span>
          {question.text}
        </b>
        <span className="flex flex-wrap items-center gap-2 text-sm text-ink-600">
          <QuestionTypeChip type={question.type} />
          {question.type !== "info" && describeAnswer(question)}
        </span>
      </div>
      {status === "pending" && <Chip variant="warning">To review</Chip>}
      <Button variant="ghost" size="icon-sm" aria-label={`Edit “${question.text}”`} title="Edit question" onClick={onEdit}>
        <PencilIcon aria-hidden />
      </Button>
      <ConfirmDialog
        trigger={
          <Button variant="ghost" size="icon-sm" aria-label={`Delete “${question.text}”`} title="Delete question">
            <Trash2Icon aria-hidden />
          </Button>
        }
        title="Delete this question?"
        description={`“${question.text}” will be removed from this quiz night. You can’t undo this.`}
        confirmLabel="Delete question"
        onConfirm={() => deleteQuestion(nightId, id)}
      />
    </div>
  );
}
