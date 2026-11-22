"use client";

import { useEffect, useMemo, useState } from "react";
import { FRESHNESS_BATCH } from "@/lib/ai/freshness";
import { checkImportFreshness } from "./actions";
import { questionsToCheckFreshness, type Review, type SetReview } from "./review";

/**
 * Asks AI which questions being imported may be out of date, as soon as the review opens
 * (and again for new questions after a sheet or column change). Flagged ones move to review.
 * If the check fails, the import still works: the library runs the same check after importing.
 */
export function useFreshnessCheck(review: Review, setReview: SetReview) {
  const pending = useMemo(() => questionsToCheckFreshness(review).slice(0, FRESHNESS_BATCH), [review]);
  const pendingKey = pending.map((question) => question.text).join("\n");
  const [failedKey, setFailedKey] = useState("");
  const isChecking = pending.length > 0 && failedKey !== pendingKey;

  useEffect(() => {
    if (!pending.length || failedKey === pendingKey) return;
    let isCurrent = true;
    void checkImportFreshness(pending).then((result) => {
      if (!isCurrent) return;
      if (!result.reasons) {
        setFailedKey(pendingKey);
        return;
      }
      const reasons = result.reasons;
      setReview((current) => ({
        ...current,
        freshness: { ...current.freshness, ...Object.fromEntries(pending.map((question, index) => [question.text, reasons[index] ?? null])) },
      }));
    });
    return () => {
      isCurrent = false;
    };
    // pendingKey stands in for pending: re-run only when the questions to check change.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pendingKey, failedKey]);

  return { isChecking, checkingCount: pending.length, hasFailed: pending.length > 0 && failedKey === pendingKey };
}
