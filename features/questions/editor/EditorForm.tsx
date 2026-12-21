"use client";

import { LoaderCircleIcon, SparklesIcon } from "@/components/icons";
import { Button } from "@/components/ui/button";
import { DialogClose, DialogDescription, DialogFooter, DialogTitle } from "@/components/ui/dialogs/dialog";
import { FormMessage } from "@/features/auth/form/FormMessage";
import type { QuestionKind } from "@/lib/questions/kinds";
import type { EditorTarget } from "./editorTarget";
import { QuestionFields } from "./QuestionFields";
import { useQuestionEditor } from "./useQuestionEditor";
import { VenueRepeatNotice } from "./VenueRepeatNotice";

function saveLabel(isPending: boolean, isEditing: boolean, isLastInRound: boolean): string {
  if (isPending) return "Saving…";
  if (isEditing) return "Save changes";
  return isLastInRound ? "Save and finish round" : "Save and next question";
}

type EditorFormProps = { target: EditorTarget; lastKind: QuestionKind; onTypeChosen: (kind: QuestionKind) => void; onDone: () => void };

/** The editor's contents for one question: type, question, answers and saving. */
export function EditorForm({ target, lastKind, onTypeChosen, onDone }: Readonly<EditorFormProps>) {
  const question = useQuestionEditor(target, lastKind, onDone);
  const { ids, editor, aiFor, aiTask, isPending } = question;
  const suggestTask = editor.draft.type === "checkbox" ? "options" : "wrong";

  return (
    <>
      <div className="grid gap-1">
        <DialogTitle>
          Round {target.roundNumber}: {target.topic}
        </DialogTitle>
        <DialogDescription>{question.isEditing ? "Edit question" : `Question ${question.questionNumber} of ${target.plannedCount}`}</DialogDescription>
      </div>

      <QuestionFields
        ids={ids}
        editor={editor}
        aiFor={aiFor}
        orgId={target.orgId}
        onTypeChosen={onTypeChosen}
        suggest={{ task: suggestTask, isBusy: aiTask === suggestTask, isDisabled: !!aiTask || isPending, onSuggest: () => question.askAi(suggestTask) }}
        afterQuestion={
          <Button variant="accent" size="sm" className="justify-self-end" disabled={!!aiTask || isPending} onClick={() => question.askAi("all")}>
            {aiTask === "all" ? <LoaderCircleIcon aria-hidden className="animate-spin" /> : <SparklesIcon aria-hidden />}
            {aiTask === "all" ? "Filling in…" : "Autofill the rest with AI"}
          </Button>
        }
      />

      <FormMessage>{question.problem}</FormMessage>
      {question.venueRepeat && <VenueRepeatNotice venueRepeat={question.venueRepeat} isPending={isPending} onSaveAnyway={() => question.save(true)} />}

      <DialogFooter>
        <DialogClose render={<Button variant="outline" />}>Cancel</DialogClose>
        <Button onClick={() => question.save()} disabled={isPending || !!aiTask}>
          {saveLabel(isPending, question.isEditing, question.isLastInRound)}
        </Button>
      </DialogFooter>
    </>
  );
}
