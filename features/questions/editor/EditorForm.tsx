"use client";

import { LoaderCircleIcon, SparklesIcon } from "@/components/icons";
import { Button } from "@/components/ui/button";
import { DialogClose, DialogDescription, DialogFooter, DialogTitle } from "@/components/ui/dialogs/dialog";
import { Notice } from "@/components/ui/feedback/notice";
import { Progress } from "@/components/ui/feedback/progress";
import { FormMessage } from "@/features/auth/form/FormMessage";
import type { QuestionKind } from "@/lib/questions/kinds";
import type { EditorTarget } from "./editorTarget";
import { QuestionFields } from "./QuestionFields";
import { useQuestionEditor } from "./useQuestionEditor";
import { VenueRepeatNotice } from "./VenueRepeatNotice";

/** The editor asks AI for the whole question at once, so no part gets its own sparkle. */
const noFieldAi = () => undefined;

function saveLabel(isPending: boolean, isEditing: boolean, isLastInRound: boolean): string {
  if (isPending) return "Saving…";
  if (isEditing) return "Save changes";
  return isLastInRound ? "Save and finish round" : "Save and next question";
}

type EditorFormProps = { target: EditorTarget; lastKind: QuestionKind; onTypeChosen: (kind: QuestionKind) => void; onDone: () => void };

/** The editor's contents for one question: type, question, answers and saving. */
export function EditorForm({ target, lastKind, onTypeChosen, onDone }: Readonly<EditorFormProps>) {
  const question = useQuestionEditor(target, lastKind, onDone);
  const { ids, editor, aiTask, isPending } = question;
  const suggestTask = editor.draft.type === "checkbox" ? "options" : "wrong";

  const aiNote = target.aiNote ?? null;
  const done = Math.min(question.questionNumber - 1, target.plannedCount);
  const blocked = isPending || !!aiTask || !!question.nightRepeat;

  return (
    <>
      <div className="grid gap-1.5">
        <DialogTitle>
          Round {target.roundNumber}: {target.topic}
        </DialogTitle>
        <DialogDescription>{question.isEditing ? "Edit question" : `Question ${question.questionNumber} of ${target.plannedCount}`}</DialogDescription>
        {!question.isEditing && (
          <Progress aria-label={`Round ${target.roundNumber} questions`} value={done} max={target.plannedCount} className="max-w-55 **:data-[slot=progress-track]:h-1.5" />
        )}
      </div>

      <QuestionFields
        ids={ids}
        editor={editor}
        // One AI button for the whole question, under the answers, instead of a sparkle on every part.
        aiFor={noFieldAi}
        orgId={target.orgId}
        onTypeChosen={onTypeChosen}
        suggest={{ task: suggestTask, isBusy: aiTask === suggestTask, isDisabled: !!aiTask || isPending || !!aiNote?.isUsedUp, onSuggest: () => question.askAi(suggestTask) }}
        onQuestionBlur={() => void question.checkRepeat()}
        belowQuestion={
          <>
            {question.nightRepeat && (
              <Notice tone="danger" role="alert" title="Already in this night">
                {question.nightRepeat}
              </Notice>
            )}
            {question.venueRepeat && <VenueRepeatNotice venueRepeat={question.venueRepeat} isPending={isPending} onSaveAnyway={() => question.save(true)} />}
          </>
        }
        afterAnswers={
          <div className="grid justify-items-end gap-1">
            <Button variant="accent" size="sm" disabled={!!aiTask || isPending || !!aiNote?.isUsedUp} onClick={() => question.askAi("all")}>
              {aiTask === "all" ? <LoaderCircleIcon aria-hidden className="animate-spin" /> : <SparklesIcon aria-hidden />}
              {aiTask === "all" ? "Filling in…" : "Fill the rest with AI"}
            </Button>
            {aiNote && <p className={`max-w-72 text-right text-xs ${aiNote.isUsedUp ? "text-danger" : "text-warning"}`}>{aiNote.text}</p>}
          </div>
        }
      />

      <FormMessage>{question.problem}</FormMessage>

      <DialogFooter>
        <DialogClose render={<Button variant="outline" />}>Cancel</DialogClose>
        {/* A new question can also be saved on its own, without starting the next one. */}
        {!question.isEditing && !question.isLastInRound && (
          <Button variant="outline" onClick={() => question.save(false, true)} disabled={blocked}>
            Save and close
          </Button>
        )}
        <Button onClick={() => question.save()} disabled={blocked}>
          {saveLabel(isPending, question.isEditing, question.isLastInRound)}
        </Button>
      </DialogFooter>
    </>
  );
}
