"use client";

import { useId, useState, useTransition } from "react";
import { CheckIcon, ChevronDownIcon, PencilIcon } from "@/components/icons";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { Chip } from "@/components/ui/badge";
import { QuestionTypeChip } from "@/features/questions/questionTypes";
import type { Difficulty } from "@/lib/questions/difficulty";
import { Button } from "@/components/ui/button";
import { FormMessage } from "@/features/auth/FormMessage";
import { AnswerEditor } from "@/features/import/AnswerEditor";
import { describeAnswer } from "@/lib/questions/storage";
import type { Question, QuestionDraft } from "@/lib/questions/types";
import { completeQuestion } from "@/lib/import/items";
import { updateAnswer } from "./actions";

type QuizQuestion = { id: string; number: number; topic?: string | null; question: Question | null; difficulty?: { level: Difficulty; percentCorrect: number } | null };

const DIFFICULTY_LABEL: Record<Difficulty, string> = { easy: "Easy", medium: "Medium", hard: "Hard" };
const DIFFICULTY_CHIP = { easy: "success", medium: "warning", hard: "destructive" } as const;

/** Reorder answers are the items' order, which isn't edited here. */
const canEditAnswer = (question: Question) => question.type !== "reorder" && question.type !== "info";

type AnswerSummaryProps = { question: Question; number: number; onEdit: () => void };

function AnswerSummary({ question, number, onEdit }: Readonly<AnswerSummaryProps>) {
  if (question.type === "info") {
    return <p className="text-[0.92rem] text-ink-600">Info slide, not scored</p>;
  }
  return (
    <div className="flex flex-wrap items-center justify-between gap-2">
      <p className="flex min-w-0 items-center gap-1.5 rounded-md bg-success-bg px-2.5 py-1.5 text-[0.92rem] text-success">
        <CheckIcon aria-hidden className="size-4 shrink-0" />
        <span className="sr-only">Answer: </span>
        <b className="min-w-0">{describeAnswer(question)}</b>
      </p>
      {canEditAnswer(question) && (
        <Button variant="outline" size="sm" aria-label={`Edit answer to question ${number}`} onClick={onEdit}>
          <PencilIcon aria-hidden />
          Edit answer
        </Button>
      )}
    </div>
  );
}

function QuestionItem({ nightId, item }: Readonly<{ nightId: string; item: QuizQuestion }>) {
  const answerId = useId();
  const [draft, setDraft] = useState<QuestionDraft | null>(null);
  const [error, setError] = useState("");
  const [isPending, startTransition] = useTransition();
  const { question } = item;

  const save = () => {
    const complete = draft && completeQuestion(draft);
    if (!complete) {
      setError("Add the answer before saving.");
      return;
    }
    startTransition(async () => {
      const result = await updateAnswer(nightId, item.id, complete);
      if (result.error) {
        setError(result.error);
      } else {
        setDraft(null);
        setError("");
      }
    });
  };

  return (
    <li className="grid grid-cols-[auto_1fr] gap-x-3.5 border-b border-ink-200 px-4 py-4 last:border-b-0 min-[860px]:px-5">
      <span
        aria-hidden
        className="mt-0.5 grid size-8 place-items-center rounded-full bg-pink-500 font-display text-sm font-extrabold text-indigo-700 shadow-[0_0_0_2px_var(--white),0_0_0_3.5px_var(--indigo-700)]"
      >
        {item.number}
      </span>
      <div className="grid min-w-0 gap-2">
        {!question ? (
          <p className="text-ink-600">This question couldn’t be read.</p>
        ) : (
          <>
            <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-1.5">
              <p className="min-w-0 flex-1 basis-80 font-bold">
                <span className="sr-only">Question {item.number}: </span>
                {question.text}
              </p>
              <span className="flex flex-wrap items-center gap-1.5">
                <QuestionTypeChip type={question.type} />
                {item.difficulty && (
                  <Chip variant={DIFFICULTY_CHIP[item.difficulty.level]} title={`${item.difficulty.percentCorrect}% got it right`}>
                    {DIFFICULTY_LABEL[item.difficulty.level]}, {item.difficulty.percentCorrect}% correct
                  </Chip>
                )}
              </span>
            </div>
            {draft ? (
              <div className="grid gap-2.5 rounded-md border-2 border-indigo-200 bg-indigo-50 p-3">
                <label htmlFor={answerId} className="font-bold">
                  Correct answer
                </label>
                <AnswerEditor id={answerId} draft={draft} onChange={setDraft} />
                <FormMessage>{error}</FormMessage>
                <div className="flex justify-end gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      setDraft(null);
                      setError("");
                    }}
                  >
                    Cancel
                  </Button>
                  <Button size="sm" onClick={save} disabled={isPending}>
                    {isPending ? "Saving…" : "Save answer"}
                  </Button>
                </div>
              </div>
            ) : (
              <AnswerSummary question={question} number={item.number} onEdit={() => setDraft({ ...question })} />
            )}
          </>
        )}
      </div>
    </li>
  );
}

export const NO_TOPIC = "No topic yet";

/** Questions grouped by topic, in the order each topic first comes up in the quiz; untagged ones last. */
export function groupByTopic(questions: QuizQuestion[]): { topic: string; questions: QuizQuestion[] }[] {
  const groups = new Map<string, { topic: string; questions: QuizQuestion[] }>();
  for (const item of questions) {
    const name = item.topic?.trim() || NO_TOPIC;
    const key = name.toLowerCase();
    if (!groups.has(key)) groups.set(key, { topic: name, questions: [] });
    groups.get(key)!.questions.push(item);
  }
  const ordered = [...groups.values()];
  return [...ordered.filter((group) => group.topic !== NO_TOPIC), ...ordered.filter((group) => group.topic === NO_TOPIC)];
}

/** The quiz's questions in a collapsible section per topic (the first one open), numbered in quiz order. */
export function QuizQuestionList({ nightId, questions }: Readonly<{ nightId: string; questions: QuizQuestion[] }>) {
  const groups = groupByTopic(questions);
  return (
    <div aria-label="Questions by topic" role="group" className="grid gap-3">
      {groups.map((group, index) => (
        <Collapsible key={group.topic} defaultOpen={index === 0} className="group overflow-hidden rounded-lg border border-ink-200 bg-white">
          <CollapsibleTrigger className="flex w-full cursor-pointer items-center justify-between gap-3 px-4 py-3.5 text-left outline-none hover:bg-ink-50 focus-visible:outline-2 focus-visible:outline-(--color-focus-ring) min-[860px]:px-5">
            <span className="flex flex-wrap items-center gap-2">
              <span className={group.topic === NO_TOPIC ? "font-display text-lg font-extrabold text-ink-600" : "font-display text-lg font-extrabold"}>{group.topic}</span>
              <Chip>
                {group.questions.length} question{group.questions.length === 1 ? "" : "s"}
              </Chip>
            </span>
            <ChevronDownIcon aria-hidden className="size-4 shrink-0 transition-transform group-data-open:rotate-180" />
          </CollapsibleTrigger>
          <CollapsibleContent>
            <ol aria-label={`${group.topic} questions`} className="border-t border-ink-200">
              {group.questions.map((item) => (
                <QuestionItem key={item.id} nightId={nightId} item={item} />
              ))}
            </ol>
          </CollapsibleContent>
        </Collapsible>
      ))}
    </div>
  );
}
