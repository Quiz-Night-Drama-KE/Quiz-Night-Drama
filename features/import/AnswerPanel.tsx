import { CheckIcon } from "@/components/icons";
import { Chip } from "@/components/ui/badge";
import type { QuestionDraft } from "@/lib/questions/types";
import { cn } from "@/lib/utils";
import { AnswerEditor } from "./AnswerEditor";

/** Has the question got a complete answer yet? */
function hasAnswer(draft: QuestionDraft): boolean {
  switch (draft.type) {
    case "button":
    case "typeanswer":
      return !!draft.answer?.trim();
    case "checkbox":
      return !!draft.answers?.length;
    case "range":
      return draft.value != null && draft.min != null && draft.max != null && draft.min <= draft.max;
    case "reorder":
      return (draft.items?.length ?? 0) >= 2;
    case "info":
      return true;
    // Imports never produce music questions (a spreadsheet has no clips).
    case "music":
      return false;
  }
}

const ANSWER_INSTRUCTIONS: Record<QuestionDraft["type"], string> = {
  button: "Choose the correct answer from the list.",
  checkbox: "Tick every option that’s correct.",
  range: "Type the correct number and the range of answers you’ll accept, so near misses count.",
  typeanswer: "Type the correct answer.",
  reorder: "The items’ order in the file is the correct order.",
  music: "",
  info: "",
};

type AnswerPanelProps = { id: string; draft: QuestionDraft; onChange: (draft: QuestionDraft) => void; canTypeNewAnswer?: boolean };

/** The answer in its own panel, with one clear instruction until it's set. */
export function AnswerPanel({ id, draft, onChange, canTypeNewAnswer = false }: Readonly<AnswerPanelProps>) {
  const isSet = hasAnswer(draft);
  return (
    <div className={cn("grid gap-2.5 rounded-md border-2 p-3", isSet ? "border-mint-400 bg-mint-50" : "border-indigo-200 bg-indigo-50")}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="flex items-center gap-1.5 font-bold">
          <span aria-hidden className={cn("inline-grid size-5 place-items-center rounded-full text-xs", isSet ? "bg-mint-700 text-white" : "bg-indigo-700 text-white")}>
            {isSet ? <CheckIcon className="size-3" /> : 1}
          </span>
          <label id={`${id}-label`} htmlFor={id}>
            Correct answer
          </label>
        </span>
        {isSet ? (
          <Chip variant="success">
            <CheckIcon aria-hidden />
            Answer set
          </Chip>
        ) : (
          <Chip variant="warning">Needs an answer</Chip>
        )}
      </div>
      <p className="text-sm text-ink-600">{ANSWER_INSTRUCTIONS[draft.type]}</p>
      <AnswerEditor id={id} draft={draft} onChange={onChange} canTypeNewAnswer={canTypeNewAnswer} />
    </div>
  );
}
