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
import { InfoSlideFields } from "../fields/InfoSlideFields";
import { MusicFields } from "../fields/MusicFields";
import { RangeFields, ReorderFields } from "../fields/NumberAndOrderFields";
import { type AiHelp, type DraftFieldsProps, QuestionPart } from "./QuestionPart";
import { QuestionTypePicker } from "./QuestionTypePicker";
import { QUESTION_TYPE_INFO } from "../questionTypes";
import type { ConvertibleDraft } from "./useConvertibleDraft";

const ANSWER_FIELDS: Record<Exclude<QuestionType, "info">, (props: Readonly<DraftFieldsProps>) => React.ReactNode> = {
  button: ButtonFields,
  checkbox: CheckboxFields,
  typeanswer: TypeAnswerFields,
  range: RangeFields,
  reorder: ReorderFields,
  music: MusicFields,
};

type SuggestOptions = { task: Extract<FieldTask, "wrong" | "options">; isBusy: boolean; isDisabled: boolean; onSuggest: () => void };

/** What changed when the type was switched, with Undo and, where AI can help, a suggestion for the empty options. */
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
  /** Kinds the host can choose between; all of them by default. */
  types?: readonly QuestionKind[];
  /** Needed to edit info slides (images are stored in the organization's folder). */
  orgId?: string;
  onTypeChosen?: (kind: QuestionKind) => void;
  suggest?: SuggestOptions;
  /** Shown right under the question box, e.g. "Round 1 already asks this". */
  belowQuestion?: React.ReactNode;
  /** Called when the host leaves the question box, e.g. to check for repeats early. */
  onQuestionBlur?: () => void;
  /** Shown under the answers, for questions that have answers: where AI can fill the rest in. */
  afterAnswers?: React.ReactNode;
  /** A field to sit next to the type picker (stacked under it on phones), e.g. Topic. */
  besideType?: React.ReactNode;
};

/** The parts every question editor shares: type, question, answers (or an info slide's fields), and what changed on a type switch. */
export function QuestionFields({ ids, editor, aiFor, types = QUESTION_KINDS, orgId, onTypeChosen, suggest, belowQuestion, onQuestionBlur, afterAnswers, besideType }: Readonly<QuestionFieldsProps>) {
  const { draft, update, attention } = editor;
  const type = draft.type;
  const kind = kindOfDraft(draft);
  const isPoll = kind === "poll";
  const AnswerFields = type === "info" ? null : kind === "truefalse" ? TrueFalseFields : ANSWER_FIELDS[type];
  // The question comes first: it's what the host came to write. The type sits under it, quietly: most stay Button.
  return (
    <>
      <QuestionPart tone="question" label={type === "info" && !isPoll ? "Title" : "Question"} labelFor={`${ids}-text`} ai={aiFor("question")}>
        <Textarea
          id={`${ids}-text`}
          rows={2}
          className="field-sizing-content max-h-60 min-h-16"
          value={draft.text}
          placeholder={type === "music" ? MUSIC_PROMPTS[draft.musicAsk] : isPoll ? "e.g. Best quiz night snack?" : "Type your question"}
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

      {AnswerFields ? (
        <AnswerFields ids={ids} draft={draft} update={update} aiFor={aiFor} attention={attention} />
      ) : (
        orgId && <InfoSlideFields ids={ids} draft={draft} update={update} orgId={orgId} isPoll={isPoll} />
      )}
      {AnswerFields && type !== "music" && afterAnswers}
    </>
  );
}
