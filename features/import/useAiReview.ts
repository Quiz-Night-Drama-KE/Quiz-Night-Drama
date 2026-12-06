"use client";

import { useRef, useState } from "react";
import { AI_REVIEW_BATCH, type AiReviewResult, toAiReviewQuestion, withAllAiFixes } from "@/lib/import/aiReview";
import type { ImportItem } from "@/lib/import/items";
import { reviewImportWithAi } from "./aiReviewAction";
import type { Review, SetReview } from "./review";

/** Batches in flight at once: quick, but well under the per-minute AI cap. */
const CONCURRENCY = 2;

export type AiReviewProgress = { isRunning: boolean; checked: number; total: number; failed: number[]; error: string };

const IDLE: AiReviewProgress = { isRunning: false, checked: 0, total: 0, failed: [], error: "" };

/**
 * "Review all with AI": sends the questions the host hasn't decided on to AI in batches, and AI fixes what it
 * finds: it fills or corrects answers (adding the right choice when no option is right any more) and wording.
 * Its notes aren't shown; a fixed question is marked so the host checks the answer. Nothing is approved, and
 * failed or skipped questions can be retried.
 */
export function useAiReview(review: Review, setReview: SetReview, attention: ImportItem[]) {
  const [progress, setProgress] = useState<AiReviewProgress>(IDLE);
  const isRunning = useRef(false);

  /** Questions AI hasn't reviewed yet and the host hasn't decided on themselves. */
  const reviewable = attention.filter((item) => !(item.index in review.decisions) && !(item.index in review.aiReview) && toAiReviewQuestion(item.draft));

  const run = async (items: ImportItem[]) => {
    if (isRunning.current || !items.length) return;
    isRunning.current = true;
    const batches: ImportItem[][] = [];
    for (let start = 0; start < items.length; start += AI_REVIEW_BATCH) batches.push(items.slice(start, start + AI_REVIEW_BATCH));
    setProgress({ isRunning: true, checked: 0, total: items.length, failed: [], error: "" });

    const sendBatch = async (batch: ImportItem[]) => {
      const questions = batch.map((item) => toAiReviewQuestion(item.draft)!);
      let result: Awaited<ReturnType<typeof reviewImportWithAi>>;
      try {
        result = await reviewImportWithAi({ questions, playedOn: review.date });
      } catch {
        result = { error: "AI isn’t available right now. Try again, or carry on by hand." };
      }
      const found: Record<number, AiReviewResult> = {};
      const failed: number[] = [];
      batch.forEach((item, position) => {
        const reviewed = "results" in result ? result.results[position] : null;
        if (reviewed) found[item.index] = reviewed;
        else failed.push(item.index);
      });
      if (Object.keys(found).length) {
        setReview((current) => {
          const edits = { ...current.edits };
          const aiFilled = { ...current.aiFilled };
          const aiReview = { ...current.aiReview };
          batch.forEach((item) => {
            const reviewed = found[item.index];
            if (!reviewed) return;
            const { draft, change } = withAllAiFixes(current.edits[item.index] ?? item.draft, reviewed.findings);
            if (draft !== (current.edits[item.index] ?? item.draft)) edits[item.index] = draft;
            if (change) aiFilled[item.index] = change;
            // Reviewed and fixed: nothing left to explain.
            aiReview[item.index] = { findings: [] };
          });
          return { ...current, edits, aiFilled, aiReview };
        });
      }
      setProgress((current) => ({
        ...current,
        checked: current.checked + batch.length,
        failed: [...current.failed, ...failed],
        error: "error" in result ? result.error : current.error,
      }));
    };

    const queue = [...batches];
    await Promise.all(
      Array.from({ length: Math.min(CONCURRENCY, queue.length) }, async () => {
        for (let batch = queue.shift(); batch; batch = queue.shift()) await sendBatch(batch);
      }),
    );
    isRunning.current = false;
    setProgress((current) => ({ ...current, isRunning: false }));
  };

  const start = () => void run(reviewable);
  const retry = () => void run(attention.filter((item) => progress.failed.includes(item.index)));

  return { progress, reviewableCount: reviewable.length, start, retry };
}
