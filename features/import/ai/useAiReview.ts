"use client";

import { useRef, useState } from "react";
import { freshnessGroups } from "@/lib/ai/freshness";
import { AI_REVIEW_BATCH, type AiReviewResult, toAiReviewQuestion, withAllAiFixes } from "@/lib/import/aiReview";
import { type ImportItem, withNewAnswer } from "@/lib/import/items";
import type { QuestionDraft } from "@/lib/questions/types";
import { reviewImportWithAi } from "./aiReviewAction";
import { fillMissingAnswers } from "../checks/fillMissingAnswers";
import { checkFreshnessGroup } from "../checks/freshnessRequest";
import { effectiveItems, isOutOfDate, questionsToCheckFreshness, type Review, type SetReview, hasNoAnswer } from "../review";
import { suggestCurrentAnswer } from "../checks/suggestions";

const CONCURRENCY = 2;

export type AiStepKey = "freshness" | "review" | "missing" | "update";

export type AiStep = { key: AiStepKey; label: string; done: number; total: number; status: "waiting" | "running" | "done" };

export type AiReviewProgress = { isRunning: boolean; hasRun: boolean; steps: AiStep[]; failed: number; error: string };

const STEP_LABELS: Record<AiStepKey, string> = {
  freshness: "Checking for out-of-date answers",
  review: "Reviewing questions and fixing answers",
  missing: "Filling in missing answers",
  update: "Updating out-of-date answers to today’s",
};

const freshSteps = (): AiStep[] => (Object.keys(STEP_LABELS) as AiStepKey[]).map((key) => ({ key, label: STEP_LABELS[key], done: 0, total: 0, status: "waiting" }));

const IDLE: AiReviewProgress = { isRunning: false, hasRun: false, steps: freshSteps(), failed: 0, error: "" };


async function inParallel<T>(items: T[], work: (item: T) => Promise<void>) {
  const queue = [...items];
  await Promise.all(Array.from({ length: Math.min(CONCURRENCY, queue.length) }, async () => {
    for (let next = queue.shift(); next !== undefined; next = queue.shift()) await work(next);
  }));
}

function batches<T>(items: T[], size: number): T[][] {
  const out: T[][] = [];
  for (let start = 0; start < items.length; start += size) out.push(items.slice(start, start + size));
  return out;
}

export function useAiReview(review: Review, setReview: SetReview) {
  const [progress, setProgress] = useState<AiReviewProgress>(IDLE);
  const isRunning = useRef(false);
  const latest = useRef(review);

  const update = (change: (current: Review) => Review) => {
    latest.current = change(latest.current);
    setReview(change);
  };
  const setStep = (key: AiStepKey, patch: Partial<AiStep>) =>
    setProgress((current) => ({ ...current, steps: current.steps.map((step) => (step.key === key ? { ...step, ...patch } : step)) }));
  const tick = (key: AiStepKey, count: number) =>
    setProgress((current) => ({ ...current, steps: current.steps.map((step) => (step.key === key ? { ...step, done: step.done + count } : step)) }));
  const tally = useRef({ failed: 0, error: "" });
  const fail = (count: number, message?: string) => {
    tally.current.failed += count;
    if (message) tally.current.error = message;
  };
  const attention = () => effectiveItems(latest.current).filter((item) => item.status !== "ready");
  const isUndecided = (item: ImportItem) => !(item.index in latest.current.decisions);

  async function checkFreshness() {
    const questions = questionsToCheckFreshness(latest.current);
    setStep("freshness", { status: "running", total: questions.length });
    await inParallel(freshnessGroups(questions), async (group) => {
      const reasons = await checkFreshnessGroup(group);
      if (reasons) update((current) => ({ ...current, freshness: { ...current.freshness, ...Object.fromEntries(group.map((question, index) => [question.text, reasons[index] ?? null])) } }));
      else fail(group.length, "AI couldn’t check some questions for out-of-date answers.");
      tick("freshness", group.length);
    });
    setStep("freshness", { status: "done" });
  }

  async function reviewAndFix() {
    const items = attention().filter((item) => isUndecided(item) && !(item.index in latest.current.aiReview) && toAiReviewQuestion(item.draft));
    setStep("review", { status: "running", total: items.length });
    await inParallel(batches(items, AI_REVIEW_BATCH), async (batch) => {
      let result: Awaited<ReturnType<typeof reviewImportWithAi>>;
      try {
        result = await reviewImportWithAi({ questions: batch.map((item) => toAiReviewQuestion(item.draft)!), playedOn: latest.current.date });
      } catch {
        result = { error: "AI isn’t available right now." };
      }
      const results: (AiReviewResult | null)[] = result && "results" in result ? result.results : [];
      update((current) => {
        const edits = { ...current.edits };
        const aiFilled = { ...current.aiFilled };
        const aiReview = { ...current.aiReview };
        batch.forEach((item, position) => {
          const reviewed = results[position];
          if (!reviewed) return;
          const before = current.edits[item.index] ?? item.draft;
          const { draft, change } = withAllAiFixes(before, reviewed.findings);
          if (draft !== before) edits[item.index] = draft;
          if (change) aiFilled[item.index] = change;
          aiReview[item.index] = { findings: [] };
        });
        return { ...current, edits, aiFilled, aiReview };
      });
      const skipped = batch.length - results.filter(Boolean).length;
      if (skipped) fail(skipped, result && "error" in result ? result.error : undefined);
      tick("review", batch.length);
    });
    setStep("review", { status: "done" });
  }

  async function fillMissing() {
    const items = effectiveItems(latest.current).filter((item) => item.draft.text && hasNoAnswer(item.draft) && isUndecided(item));
    setStep("missing", { status: "running", total: items.length });
    for (const batch of batches(items, 30)) {
      const result = await fillMissingAnswers(batch).catch(() => ({ filled: {} as Record<number, QuestionDraft>, error: "AI isn’t available right now." }));
      update((current) => ({
        ...current,
        edits: { ...current.edits, ...result.filled },
        aiFilled: { ...current.aiFilled, ...Object.fromEntries(Object.keys(result.filled).map((index) => [index, "answer" as const])) },
      }));
      const missed = batch.length - Object.keys(result.filled).length;
      if (missed) fail(missed, result.error);
      tick("missing", batch.length);
    }
    setStep("missing", { status: "done" });
  }

  async function updateOutOfDate() {
    const items = attention().filter(
      (item) => isOutOfDate(item) && isUndecided(item) && latest.current.aiFilled[item.index] !== "update" && (item.draft.type === "button" || item.draft.type === "typeanswer"),
    );
    setStep("update", { status: "running", total: items.length });
    await inParallel(items, async (item) => {
      const { draft } = item;
      const answer = draft.answer || "";
      let result: Awaited<ReturnType<typeof suggestCurrentAnswer>>;
      try {
        result = await suggestCurrentAnswer({ text: draft.text ?? "", answer, options: draft.options ?? [], playedOn: latest.current.date });
      } catch {
        result = { error: "AI isn’t available right now." };
      }
      if (result && "answer" in result && result.answer) {
        const today = result.answer;
        const { source } = result;
        update((current) => ({
          ...current,
          edits: { ...current.edits, [item.index]: withNewAnswer(current.edits[item.index] ?? draft, today) },
          aiFilled: { ...current.aiFilled, [item.index]: "update" },
          aiSources: source ? { ...current.aiSources, [item.index]: source } : current.aiSources,
        }));
      } else if (!result || "error" in result) {
        fail(1, result?.error);
      }
      tick("update", 1);
    });
    setStep("update", { status: "done" });
  }

  const start = async () => {
    if (isRunning.current) return;
    isRunning.current = true;
    latest.current = review;
    tally.current = { failed: 0, error: "" };
    setProgress({ isRunning: true, hasRun: true, steps: freshSteps(), failed: 0, error: "" });
    try {
      await checkFreshness();
      await reviewAndFix();
      await fillMissing();
      await updateOutOfDate();
      update((current) => ({
        ...current,
        aiReview: { ...current.aiReview, ...Object.fromEntries(Object.entries(current.aiFilled).filter(([, change]) => change === "update").map(([index]) => [index, { findings: [] }])) },
      }));
    } finally {
      isRunning.current = false;
      const { failed, error } = tally.current;
      setProgress((current) => ({ ...current, isRunning: false, failed, error }));
    }
  };

  return { progress, start: () => void start() };
}
