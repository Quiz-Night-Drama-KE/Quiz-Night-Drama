"use client";

import { LoaderCircleIcon, SparklesIcon } from "@/components/icons";
import { Button } from "@/components/ui/button";
import { Notice } from "@/components/ui/feedback/notice";
import { Textarea } from "@/components/ui/inputs/textarea";
import type { FieldTask } from "@/lib/ai/prompts";
import { MUSIC_PROMPTS } from "@/lib/questions/music";
import { kindOfDraft, QUESTION_KINDS, type QuestionKind } from "@/lib/questions/kinds";
import type { QuestionType } from "@/lib/questions/types";
import { ButtonFields, CheckboxFields, TrueFalseFields, TypeAnswerFields } from "../fields/ChoiceAnswerFields";
import { MusicFields } from "../fields/MusicFields";
import { RangeFields, ReorderFields } from "../fields/NumberAndOrderFields";
import { type AiHelp, type DraftFieldsProps, QuestionPart } from "./QuestionPart";
import { QuestionTypePicker } from "./QuestionTypePicker";
import { QUESTION_TYPE_INFO } from "../questionTypes";
import type { ConvertibleDraft } from "./useConvertibleDraft";

const ANSWER_FIELDS: Record<QuestionType, (props: Readonly<DraftFieldsProps>) => React.ReactNode> = {
  button: ButtonFields,
  checkbox: CheckboxFields,
  typeanswer: TypeAnswerFields,
  range: RangeFields,
  reorder: ReorderFields,
  music: MusicFields,
};

type SuggestOptions = { task: Extract<FieldTask, "wrong" | "options">; isBusy: boolean; isDisabled: boolean; onSuggest: () => void };

function SwitchNotice({ editor, suggest }: Readonly<{ editor: ConvertibleDraft; suggest?: SuggestOptions }>) {
  const { switchedFrom, draft, attention } = editor;
  if (!switchedFrom) return null;
  const from = QUESTION_TYPE_INFO[switchedFrom].label;
  const to = QUESTION_TYPE_INFO[kindOfDraft(draft)].label;
  const hasAttention = Object.keys(attention).length > 0;
  const blanksToFill = draft.type === "button" ? draft.wrong.some((wrong) => !wrong.trim()) : draft.checkboxOptions.some((option) => !option.text.trim());
  const canSuggest = !!suggest && !draft.trueFalse && ((draft.type === "button" && suggest.task === "wrong") || (draft.type === "checkbox" && suggest.task === "options")) && blanksToFill;
  return (
    <Notice
      role="status"
      tone={hasAttention ? "warning" : "info"}
      title={`Changed from ${from} to ${to}`}
      action={
        <span className="flex flex-wrap gap-2">
          <Button type="button" size="sm" variant="outline" onClick={editor.undoSwitch}>
            Switch back to {from}
          </Button>
          {canSuggest && (
            <Button type="button" size="sm" variant="outline" disabled={suggest.isDisabled} onClick={suggest.onSuggest}>
              {suggest.isBusy ? <LoaderCircleIcon aria-hidden className="animate-spin" /> : <SparklesIcon aria-hidden />}
              {suggest.isBusy ? "Suggesting…" : draft.type === "button" ? "Suggest wrong options with AI" : "Suggest options with AI"}
            </Button>
          )}
        </span>
      }
    >
      {hasAttention ? "We kept what fits. The parts marked “Check this” need a look." : "We kept what fits. Switching back restores what you had."}
    </Notice>
  );
}

type QuestionFieldsProps = {
  ids: string;
  editor: ConvertibleDraft;
  aiFor: (task: FieldTask) => AiHelp | undefined;
  types?: readonly QuestionKind[];
  onTypeChosen?: (kind: QuestionKind) => void;
  suggest?: SuggestOptions;
  belowQuestion?: React.ReactNode;
  onQuestionBlur?: () => void;
  afterAnswers?: React.ReactNode;
  besideType?: React.ReactNode;
};

export function QuestionFields({ ids, editor, aiFor, types = QUESTION_KINDS, onTypeChosen, suggest, belowQuestion, onQuestionBlur, afterAnswers, besideType }: Readonly<QuestionFieldsProps>) {
  const { draft, update, attention } = editor;
  const type = draft.type;
  const kind = kindOfDraft(draft);
  const AnswerFields = kind === "truefalse" ? TrueFalseFields : ANSWER_FIELDS[type];
  return (
    <>
      <QuestionPart tone="question" label="Question" labelFor={`${ids}-text`} ai={aiFor("question")}>
        <Textarea
          id={`${ids}-text`}
          rows={2}
          className="field-sizing-content max-h-60 min-h-16"
          value={draft.text}
          placeholder={type === "music" ? MUSIC_PROMPTS[draft.musicAsk] : "Type your question"}
          onChange={(event) => update({ text: event.target.value })}
          onBlur={onQuestionBlur}
        />
      </QuestionPart>
      {belowQuestion}
      <div className={besideType ? "grid items-start gap-3 min-[560px]:grid-cols-2" : undefined}>
        <QuestionTypePicker
          labelId={`${ids}-types`}
          value={kind}
          types={types}
          stacked={!!besideType}
          onChange={(chosen) => {
            editor.changeKind(chosen);
            onTypeChosen?.(chosen);
          }}
        />
        {besideType}
      </div>
      <SwitchNotice editor={editor} suggest={suggest} />

      <AnswerFields ids={ids} draft={draft} update={update} aiFor={aiFor} attention={attention} />
      {type !== "music" && afterAnswers}
    </>
  );
}
