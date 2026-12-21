"use client";

import { useRouter } from "next/navigation";
import { useId, useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { DialogClose, DialogDescription, DialogFooter, DialogTitle } from "@/components/ui/dialogs/dialog";
import { Dialog, DialogContent } from "@/components/ui/dialogs/dialog";
import { Input } from "@/components/ui/inputs/input";
import { Notice } from "@/components/ui/feedback/notice";
import { useUnsavedChanges } from "@/components/ui/unsaved-changes";
import { FormMessage } from "@/features/auth/form/FormMessage";
import { QuestionFields } from "@/features/questions/editor/QuestionFields";
import { QUESTION_TYPE_INFO } from "@/features/questions/questionTypes";
import { useConvertibleDraft } from "@/features/questions/editor/useConvertibleDraft";
import { valuesDiffer } from "@/lib/forms/dirtiness";
import { draftFromQuestion, questionFromDraft } from "@/lib/questions/draft";
import { QUESTION_TYPES } from "@/lib/questions/types";
import { updateLibraryQuestion } from "../libraryData/libraryActions";
import type { LibraryItem } from "../types";

/** Info slides aren't listed on the Questions page, so a question can't be turned into one here. */
const LIBRARY_TYPES = QUESTION_TYPES.filter((type) => type !== "info");

type EditorBodyProps = { item: LibraryItem; topics: string[]; onDone: () => void };

/** The editor's contents for one question: text, answer or options, and topic. */
function EditorBody({ item, topics, onDone }: Readonly<EditorBodyProps>) {
  const ids = useId();
  const router = useRouter();
  const editor = useConvertibleDraft(draftFromQuestion(item.question));
  const { draft } = editor;
  const [topic, setTopic] = useState(item.topic ?? "");
  const [original] = useState({ draft, topic });
  useUnsavedChanges(valuesDiffer({ draft, topic }, original));
  const [problem, setProblem] = useState("");
  const [isPending, startTransition] = useTransition();
  const noAi = () => undefined;
  // The shared draft state, with the last problem cleared whenever the host changes something.
  const withProblemCleared =
    <Args extends unknown[]>(change: (...args: Args) => unknown) =>
    (...args: Args) => {
      change(...args);
      setProblem("");
    };
  const editing = {
    ...editor,
    update: withProblemCleared(editor.update),
    changeType: withProblemCleared(editor.changeType),
    undoSwitch: withProblemCleared(editor.undoSwitch),
  };

  const save = () => {
    const result = questionFromDraft(draft);
    if ("problem" in result) return setProblem(result.problem);
    startTransition(async () => {
      const response = await updateLibraryQuestion({ questionId: item.id, question: result.question, topic, resolvesFlag: !!item.outOfDate });
      if (response.error) return setProblem(response.error);
      router.refresh();
      onDone();
    });
  };

  return (
    <>
      <div className="grid gap-1">
        <DialogTitle>Edit question</DialogTitle>
        <DialogDescription>
          {QUESTION_TYPE_INFO[draft.type].label}, from {item.fromTitle || "a past quiz"}. The change applies to the question in your library and in that past quiz.
        </DialogDescription>
      </div>
      {item.outOfDate && (
        <Notice tone="warning" title="May be out of date">
          {item.outOfDate} Saving your edit clears this flag.
        </Notice>
      )}
      <QuestionFields
        ids={ids}
        editor={editing}
        aiFor={noAi}
        types={LIBRARY_TYPES}
        besideType={
          <div className="grid gap-1">
            <label htmlFor={`${ids}-topic`} className="text-sm font-bold">
              Topic
            </label>
            <Input id={`${ids}-topic`} list={`${ids}-topics`} maxLength={80} value={topic} placeholder="e.g. Geography" onChange={(event) => setTopic(event.target.value)} />
            <datalist id={`${ids}-topics`}>
              {topics.map((name) => (
                <option key={name} value={name} />
              ))}
            </datalist>
          </div>
        }
      />
      <FormMessage>{problem}</FormMessage>
      <DialogFooter>
        <DialogClose render={<Button variant="outline" />}>Cancel</DialogClose>
        <Button onClick={save} disabled={isPending}>
          {isPending ? "Saving…" : "Save changes"}
        </Button>
      </DialogFooter>
    </>
  );
}

type LibraryQuestionEditorProps = { item: LibraryItem | null; topics: string[]; onClose: () => void };

/** Edit a past question in a dialog (a bottom sheet on phones); closing with unsaved changes asks first. */
export function LibraryQuestionEditor({ item, topics, onClose }: Readonly<LibraryQuestionEditorProps>) {
  return (
    <Dialog open={!!item} onOpenChange={(open) => !open && onClose()}>
      <DialogContent>{item && <EditorBody key={item.id} item={item} topics={topics} onDone={onClose} />}</DialogContent>
    </Dialog>
  );
}
