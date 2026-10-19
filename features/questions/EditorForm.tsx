"use client";

import { LoaderCircleIcon, SparklesIcon } from "@/components/icons";
import { Button } from "@/components/ui/button";
import { DialogClose, DialogDescription, DialogFooter, DialogTitle } from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { FormMessage } from "@/features/auth/FormMessage";
import type { QuestionType } from "@/lib/questions/types";
import { ButtonFields, CheckboxFields, TypeAnswerFields } from "./ChoiceAnswerFields";
import type { EditorTarget } from "./editorTarget";
import { InfoSlideFields } from "./InfoSlideFields";
import { RangeFields, ReorderFields } from "./NumberAndOrderFields";
import { type DraftFieldsProps, QuestionPart } from "./QuestionPart";
import { QuestionTypePicker } from "./QuestionTypePicker";
import { useQuestionEditor } from "./useQuestionEditor";
import { VenueRepeatNotice } from "./VenueRepeatNotice";

const ANSWER_FIELDS: Record<Exclude<QuestionType, "info">, (props: Readonly<DraftFieldsProps>) => React.ReactNode> = {
  button: ButtonFields,
  checkbox: CheckboxFields,
  typeanswer: TypeAnswerFields,
  range: RangeFields,
  reorder: ReorderFields,
};

function saveLabel(isPending: boolean, isEditing: boolean, isLastInRound: boolean): string {
  if (isPending) return "Saving…";
  if (isEditing) return "Save changes";
  return isLastInRound ? "Save and finish round" : "Save and next question";
}

type EditorFormProps = { target: EditorTarget; lastType: QuestionType; onTypeChosen: (type: QuestionType) => void; onDone: () => void };

/** The editor's contents for one question: type, question, answers and saving. */
export function EditorForm({ target, lastType, onTypeChosen, onDone }: Readonly<EditorFormProps>) {
  const editor = useQuestionEditor(target, lastType, onDone);
  const { ids, draft, update, aiFor, aiTask, isPending } = editor;
  const type = draft.type;
  const AnswerFields = type === "info" ? null : ANSWER_FIELDS[type];

  return (
    <>
      <div className="grid gap-1">
        <DialogTitle>
          Round {target.roundNumber}: {target.topic}
        </DialogTitle>
        <DialogDescription>{editor.isEditing ? "Edit question" : `Question ${editor.questionNumber} of ${target.plannedCount}`}</DialogDescription>
      </div>

      <QuestionTypePicker
        labelId={`${ids}-types`}
        value={type}
        onChange={(chosen) => {
          update({ type: chosen });
          onTypeChosen(chosen);
        }}
      />

      <QuestionPart tone="question" label={type === "info" ? "Title" : "Question"} labelFor={`${ids}-text`} ai={aiFor("question")}>
        <Textarea id={`${ids}-text`} rows={2} value={draft.text} placeholder="Required" onChange={(event) => update({ text: event.target.value })} />
      </QuestionPart>

      {AnswerFields ? (
        <>
          <AnswerFields ids={ids} draft={draft} update={update} aiFor={aiFor} />
          <Button variant="accent" size="lg" disabled={!!aiTask || isPending} onClick={() => editor.askAi("all")}>
            {aiTask === "all" ? <LoaderCircleIcon aria-hidden className="animate-spin" /> : <SparklesIcon aria-hidden />}
            {aiTask === "all" ? "Filling in…" : "Autocomplete with AI"}
          </Button>
        </>
      ) : (
        <InfoSlideFields ids={ids} draft={draft} update={update} orgId={target.orgId} />
      )}

      <FormMessage>{editor.problem}</FormMessage>
      {editor.venueRepeat && <VenueRepeatNotice venueRepeat={editor.venueRepeat} isPending={isPending} onSaveAnyway={() => editor.save(true)} />}

      <DialogFooter>
        <DialogClose render={<Button variant="ghost" />}>Cancel</DialogClose>
        <Button onClick={() => editor.save()} disabled={isPending || !!aiTask}>
          {saveLabel(isPending, editor.isEditing, editor.isLastInRound)}
        </Button>
      </DialogFooter>
    </>
  );
}
