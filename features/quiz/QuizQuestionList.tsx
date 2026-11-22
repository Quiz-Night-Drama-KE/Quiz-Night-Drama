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
import { categoryFor } from "@/lib/bank/categories";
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

/** Most quiz nights run rounds of 10; imports keep the questions' order but not where rounds began. */
export const ROUND_SIZE = 10;

export const GENERAL_KNOWLEDGE = "General Knowledge";

/** What "General Knowledge" is worth to a round: a category must fit more questions than this to beat it. */
const MIXED_ROUND_FIT = 3;

/** How many of a round's questions are in each category (older narrow topics count towards theirs). */
function categoryCounts(questions: QuizQuestion[]): Map<string, number> {
  const counts = new Map<string, number>();
  for (const item of questions) {
    const topic = item.topic?.trim();
    if (!topic) continue;
    const category = categoryFor(topic) ?? topic;
    counts.set(category, (counts.get(category) ?? 0) + 1);
  }
  return counts;
}

/**
 * Names every round at once, each with a different name: a quiz never runs two rounds on the same
 * topic. Picks the names that fit the most questions overall; "General Knowledge" (fitting none in
 * particular) can go to one round. A round with nothing sorted yet gets no name.
 */
export function roundNames(rounds: QuizQuestion[][]): (string | null)[] {
  const counts = rounds.map(categoryCounts);
  // Each round's 4 best-fitting categories, plus General Knowledge: enough choice, few combinations.
  const options = counts.map((round) => [...[...round.entries()].sort((x, y) => y[1] - x[1]).slice(0, 4).map(([name]) => name), GENERAL_KNOWLEDGE]);
  let best: { score: number; names: (string | null)[] } = { score: -1, names: rounds.map(() => null) };
  const choose = (index: number, used: Set<string>, names: (string | null)[], score: number) => {
    if (index === rounds.length) {
      if (score > best.score) best = { score, names: [...names] };
      return;
    }
    if (!counts[index].size) return choose(index + 1, used, [...names, null], score);
    const free = options[index].filter((name) => !used.has(name));
    // Every option already taken: leave this round unnamed rather than repeat a name.
    if (!free.length) return choose(index + 1, used, [...names, null], score);
    for (const name of free) {
      const fit = name === GENERAL_KNOWLEDGE ? MIXED_ROUND_FIT : (counts[index].get(name) ?? 0);
      choose(index + 1, new Set([...used, name]), [...names, name], score + fit);
    }
  };
  // At most 5 options a round, so even 8 rounds is a quick search; very long quizzes fall back to numbers.
  if (rounds.length <= 8) choose(0, new Set(), [], 0);
  return best.names;
}

/** The quiz's questions in rounds of ROUND_SIZE, in quiz order, each with its own name. */
export function groupIntoRounds(questions: QuizQuestion[]): { title: string; questions: QuizQuestion[] }[] {
  const ordered = [...questions].sort((a, b) => a.number - b.number);
  const rounds: QuizQuestion[][] = [];
  for (let start = 0; start < ordered.length; start += ROUND_SIZE) rounds.push(ordered.slice(start, start + ROUND_SIZE));
  const names = roundNames(rounds);
  return rounds.map((round, index) => ({ title: names[index] ? `Round ${index + 1}: ${names[index]}` : `Round ${index + 1}`, questions: round }));
}

/** The quiz's questions in a collapsible section per round (the first one open), numbered in quiz order. */
export function QuizQuestionList({ nightId, questions }: Readonly<{ nightId: string; questions: QuizQuestion[] }>) {
  const groups = groupIntoRounds(questions);
  return (
    <div aria-label="Questions by round" role="group" className="grid gap-3">
      {groups.map((group, index) => (
        <Collapsible key={group.title} defaultOpen={index === 0} className="group overflow-hidden rounded-lg border border-ink-200 bg-white">
          <CollapsibleTrigger className="flex w-full cursor-pointer items-center justify-between gap-3 px-4 py-3.5 text-left outline-none hover:bg-ink-50 focus-visible:outline-2 focus-visible:outline-(--color-focus-ring) min-[860px]:px-5">
            <span className="flex flex-wrap items-center gap-2">
              <span className="font-display text-lg font-extrabold">{group.title}</span>
              <Chip>
                {group.questions.length} question{group.questions.length === 1 ? "" : "s"}
              </Chip>
            </span>
            <ChevronDownIcon aria-hidden className="size-4 shrink-0 transition-transform group-data-open:rotate-180" />
          </CollapsibleTrigger>
          <CollapsibleContent>
            <ol aria-label={`${group.title} questions`} className="border-t border-ink-200">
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
