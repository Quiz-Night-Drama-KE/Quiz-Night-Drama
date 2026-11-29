"use client";

import { useState, useTransition } from "react";
import { completeQuestion, type ImportItem, withNewAnswer } from "@/lib/import/items";
import type { QuestionDraft } from "@/lib/questions/types";
import { findQuestionProblem } from "@/lib/questions/validate";
import { importQuiz } from "./importQuiz";
import { suggestCurrentAnswer } from "./suggestions";
import { fillMissingAnswers } from "./fillMissingAnswers";
import { type AiChange, type Decision, decisionFor, isOutOfDate, type Review, type SetReview } from "./review";

type ReviewActionsInput = { review: Review; setReview: SetReview; attention: ImportItem[]; approved: ImportItem[]; onImported: () => void };

/** Deciding questions, approving the rest (with AI-filled answers) and running the import. */
export function useReviewActions({ review, setReview, attention, approved, onImported }: ReviewActionsInput) {
  const [error, setError] = useState("");
  const [isFilling, setIsFilling] = useState(false);
  const [fixingIndex, setFixingIndex] = useState<number | null>(null);
  /** Not an error: AI couldn't confirm today's answer, so it's the host's call. */
  const [notice, setNotice] = useState("");
  const [isPending, startTransition] = useTransition();

  const decide = (target: ImportItem, decision: Decision) => {
    setError("");
    if (decision === "approve") {
      if (!target.draft.text) return setError("This row has no question, so it can’t be imported.");
      const problem = findQuestionProblem(target.draft);
      if (problem) return setError(problem);
    }
    setReview((current) => {
      const decisions = { ...current.decisions, [target.index]: decision };
      // Move on to the next question still to decide, wrapping around.
      const here = attention.findIndex((candidate) => candidate.index === target.index);
      const next = [...attention.slice(here + 1), ...attention.slice(0, here)].find((candidate) => !decisionFor(candidate, decisions));
      return { ...current, decisions, current: next ? attention.indexOf(next) : current.current };
    });
  };

  /** Approves every undecided question, the one on screen included, filling missing answers with AI first. */
  const toDecide = attention.filter((candidate) => !decisionFor(candidate, review.decisions));
  const needsAnswer = toDecide.filter((candidate) => candidate.draft.text && candidate.draft.type !== "info" && findQuestionProblem(candidate.draft));
  /** Whether "approve all" will ask AI for missing answers, so the button can say so. */
  const willFillWithAi = needsAnswer.length > 0;

  const approveRemaining = async () => {
    let filled: Record<number, QuestionDraft> = {};
    setError("");
    if (needsAnswer.length) {
      setIsFilling(true);
      const result = await fillMissingAnswers(needsAnswer);
      setIsFilling(false);
      if (result.error) setError(`${result.error} Questions that already had answers were still approved.`);
      filled = result.filled;
    }
    const draftOf = (candidate: ImportItem) => filled[candidate.index] ?? candidate.draft;
    const approvable = toDecide.filter((candidate) => draftOf(candidate).text && !findQuestionProblem(draftOf(candidate)));
    const skipped = toDecide.length - approvable.length;
    setReview((current) => ({
      ...current,
      edits: { ...current.edits, ...filled },
      aiFilled: { ...current.aiFilled, ...Object.fromEntries(Object.keys(filled).map((index) => [index, "answer" as const])) },
      decisions: { ...current.decisions, ...Object.fromEntries(approvable.map((candidate) => [candidate.index, "approve" as const])) },
    }));
    if (skipped) setError((previous) => previous || `${skipped} couldn’t be approved. Add their answers by hand.`);
  };

  /** Which one-click AI fix this question gets, if any: fill its missing answer, or update an out-of-date one to today's. */
  const aiFixFor = (target: ImportItem): AiChange | null => {
    if (!target.draft.text || target.draft.type === "info") return null;
    if (hasNoAnswer(target.draft)) return "answer";
    return isOutOfDate(target) && (target.draft.type === "button" || target.draft.type === "typeanswer") ? "update" : null;
  };

  /** Lets AI fix one question, then approves it in the same click, like "approve all" does for the rest. */
  const aiFixAndApprove = async (target: ImportItem) => {
    const fix = aiFixFor(target);
    if (!fix) return;
    setError("");
    setNotice("");
    setFixingIndex(target.index);
    const draft: UpdateResult = fix === "answer" ? await filledDraft(target) : await updatedDraft(target, review.date);
    setFixingIndex(null);
    if ("unsure" in draft) return setNotice(draft.unsure);
    if ("error" in draft) return setError(draft.error);
    if (findQuestionProblem(draft.draft)) return setError("AI’s suggestion wasn’t usable. Fix this question by hand.");
    const { source } = draft;
    setReview((current) => ({
      ...current,
      edits: { ...current.edits, [target.index]: draft.draft },
      aiFilled: { ...current.aiFilled, [target.index]: fix },
      aiSources: source ? { ...current.aiSources, [target.index]: source } : current.aiSources,
    }));
    decide({ ...target, draft: draft.draft }, "approve");
  };

  const runImport = () =>
    startTransition(async () => {
      const questions = approved.flatMap((candidate) => {
        const question = completeQuestion(candidate.draft);
        return question ? [{ question, ...(candidate.stats ? { stats: candidate.stats } : {}) }] : [];
      });
      const result = await importQuiz({ title: review.title, date: review.date, questions });
      if (result.error) setError(result.error);
      else onImported();
    });

  return { error, notice, isFilling, isPending, willFillWithAi, fixingIndex, aiFixFor, decide, aiFixAndApprove, approveRemaining, runImport };
}

async function filledDraft(target: ImportItem): Promise<{ draft: QuestionDraft } | { error: string }> {
  const result = await fillMissingAnswers([target]);
  const draft = result.filled[target.index];
  return draft ? { draft } : { error: result.error ?? "AI couldn’t find the answer. Choose it by hand." };
}

type UpdateResult = { draft: QuestionDraft; source?: { title: string; url: string } } | { error: string } | { unsure: string };

/** Today's answer, which AI looks up on the web, swapped into the options if the quiz never offered it. */
async function updatedDraft(target: ImportItem, playedOn: string): Promise<UpdateResult> {
  const { draft } = target;
  const result = await suggestCurrentAnswer({ text: draft.text ?? "", answer: currentAnswer(draft), options: draft.options ?? [], playedOn });
  if ("error" in result) return { error: result.error };
  if (!result.answer) return { unsure: "AI couldn’t confirm today’s answer online. Type it under “Answer not in the list?”, or approve it as it is." };
  return { draft: withNewAnswer(draft, result.answer), ...(result.source ? { source: result.source } : {}) };
}

function currentAnswer(draft: QuestionDraft): string {
  return draft.answer || draft.answers?.join(", ") || (draft.value != null ? String(draft.value) : "");
}

/** No correct answer chosen yet: the one problem AI can fix (it can't fix, say, a wrong number of options). */
function hasNoAnswer(draft: QuestionDraft): boolean {
  return !draft.answer && !draft.answers?.length && draft.value == null && draft.min == null && !draft.items?.length;
}
