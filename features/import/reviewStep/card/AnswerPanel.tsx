import { useId } from "react";
import type { ImportItem } from "@/lib/import/items";
import type { QuestionDraft } from "@/lib/questions/types";
import { AnswerEditor } from "./AnswerEditor";
import { type AiChange, isOutOfDate } from "@/features/import/review";

const ANSWER_HINT: Record<QuestionDraft["type"], string> = {
  button: "Choose the correct option.",
  checkbox: "Tick every option that’s correct.",
  range: "The correct number and the range you’ll accept.",
  typeanswer: "",
  reorder: "The items’ order in the file is the correct order.",
  music: "",
  info: "",
};

type AnswerPanelProps = {
  item: ImportItem;
  onEdit: (draft: QuestionDraft) => void;
  aiChange?: AiChange;
  isAiChecked: boolean;
};

/** The question's correct answer, with a hint for how to set it. */
export function AnswerPanel({ item, onEdit, aiChange, isAiChecked }: Readonly<AnswerPanelProps>) {
  const answerId = useId();
  const { draft } = item;
  return (
    <div className="grid gap-1.5">
      <label htmlFor={answerId} className="text-sm font-bold text-ink-700">
        Correct answer
      </label>
      {ANSWER_HINT[draft.type] && (
        <p className="-mt-1 text-sm text-ink-600">
          {ANSWER_HINT[draft.type]}
        </p>
      )}
      <AnswerEditor
        id={answerId}
        draft={draft}
        onChange={onEdit}
        canTypeNewAnswer={isOutOfDate(item) && !aiChange && !isAiChecked}
      />
    </div>
  );
}
