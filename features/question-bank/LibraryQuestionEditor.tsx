"use client";

import { useRouter } from "next/navigation";
import { useId, useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { DialogClose, DialogDescription, DialogFooter, DialogTitle } from "@/components/ui/dialog";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Notice } from "@/components/ui/notice";
import { Textarea } from "@/components/ui/textarea";
import { useUnsavedChanges } from "@/components/ui/unsaved-changes";
import { FormMessage } from "@/features/auth/FormMessage";
import { ButtonFields, CheckboxFields, TypeAnswerFields } from "@/features/questions/ChoiceAnswerFields";
import { RangeFields, ReorderFields } from "@/features/questions/NumberAndOrderFields";
import { type DraftFieldsProps, QuestionPart } from "@/features/questions/QuestionPart";
import { QUESTION_TYPE_INFO } from "@/features/questions/questionTypes";
import { valuesDiffer } from "@/lib/forms/dirtiness";
import { draftFromQuestion, type QuestionDraft, questionFromDraft } from "@/lib/questions/draft";
import type { QuestionType } from "@/lib/questions/types";
import { updateLibraryQuestion } from "./libraryActions";
import type { LibraryItem } from "./types";

const ANSWER_FIELDS: Record<Exclude<QuestionType, "info">, (props: Readonly<DraftFieldsProps>) => React.ReactNode> = {
  button: ButtonFields,
  checkbox: CheckboxFields,
  typeanswer: TypeAnswerFields,
  range: RangeFields,
  reorder: ReorderFields,
};

type EditorBodyProps = { item: LibraryItem; topics: string[]; onDone: () => void };

/** The editor's contents for one question: text, answer or options, and topic. */
function EditorBody({ item, topics, onDone }: Readonly<EditorBodyProps>) {
  const ids = useId();
  const router = useRouter();
  const [draft, setDraft] = useState<QuestionDraft>(() => draftFromQuestion(item.question));
  const [topic, setTopic] = useState(item.topic ?? "");
  const [original] = useState({ draft, topic });
  useUnsavedChanges(valuesDiffer({ draft, topic }, original));
  const [problem, setProblem] = useState("");
  const [isPending, startTransition] = useTransition();
  const type = draft.type as Exclude<QuestionType, "info">;
  const AnswerFields = ANSWER_FIELDS[type];
  const update = (change: Partial<QuestionDraft>) => {
    setDraft((previous) => ({ ...previous, ...change }));
    setProblem("");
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
          {QUESTION_TYPE_INFO[type].label} · from {item.fromTitle || "a past quiz"}. The change applies to the question in your library and in that past quiz.
        </DialogDescription>
      </div>
      {item.outOfDate && (
        <Notice tone="warning" title="May be out of date">
          {item.outOfDate} Saving your edit clears this flag.
        </Notice>
      )}
      <QuestionPart tone="question" label="Question" labelFor={`${ids}-text`}>
        <Textarea id={`${ids}-text`} rows={2} value={draft.text} placeholder="Required" onChange={(event) => update({ text: event.target.value })} />
      </QuestionPart>
      <AnswerFields ids={ids} draft={draft} update={update} aiFor={() => undefined} />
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
      <FormMessage>{problem}</FormMessage>
      <DialogFooter>
        <DialogClose render={<Button variant="ghost" />}>Cancel</DialogClose>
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
