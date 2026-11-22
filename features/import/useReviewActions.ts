"use client";

import { useState, useTransition } from "react";
import { completeQuestion, type ImportItem } from "@/lib/import/items";
import type { QuestionDraft } from "@/lib/questions/types";
import { findQuestionProblem } from "@/lib/questions/validate";
import { importQuiz } from "./actions";
import { fillMissingAnswers } from "./fillMissingAnswers";
import { type Decision, decisionFor, type Review, type SetReview } from "./review";

type ReviewActionsInput = { review: Review; setReview: SetReview; attention: ImportItem[]; approved: ImportItem[]; onImported: () => void };

/** Deciding questions, approving the rest (with AI-filled answers) and running the import. */
export function useReviewActions({ review, setReview, attention, approved, onImported }: ReviewActionsInput) {
  const [error, setError] = useState("");
  const [isFilling, setIsFilling] = useState(false);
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
      aiFilled: { ...current.aiFilled, ...Object.fromEntries(Object.keys(filled).map((index) => [index, true as const])) },
      decisions: { ...current.decisions, ...Object.fromEntries(approvable.map((candidate) => [candidate.index, "approve" as const])) },
    }));
    if (skipped) setError((previous) => previous || `${skipped} couldn’t be approved. Add their answers by hand.`);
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

  return { error, isFilling, isPending, willFillWithAi, decide, approveRemaining, runImport };
}
