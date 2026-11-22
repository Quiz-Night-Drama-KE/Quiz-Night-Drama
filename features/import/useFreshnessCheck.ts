"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { freshnessGroups } from "@/lib/ai/freshness";
import { questionsToCheckFreshness, type Review, type SetReview } from "./review";

/** At most this many questions are checked per review; more would hit the per-minute AI cap. */
const MAX_CHECKED = 150;

type Question = ReturnType<typeof questionsToCheckFreshness>[number];

/** Waits before each retry of a failed group: a busy moment or the per-minute AI cap usually clears. */
const RETRY_DELAYS_MS = [3000, 10000];

async function checkGroup(group: Question[]): Promise<(string | null)[] | null> {
  for (const delay of [0, ...RETRY_DELAYS_MS]) {
    if (delay) await new Promise((resolve) => setTimeout(resolve, delay));
    const reasons = await requestGroup(group);
    if (reasons) return reasons;
  }
  return null;
}

async function requestGroup(group: Question[]): Promise<(string | null)[] | null> {
  try {
    const response = await fetch("/api/import/freshness", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(group) });
    const result = (await response.json()) as { reasons?: (string | null)[] };
    return result.reasons ?? null;
  } catch {
    return null;
  }
}

/**
 * Asks AI which questions being imported may be out of date, as soon as the review opens
 * (and again for new questions after a sheet or column change). Questions go in small groups
 * at the same time, so it's quick and the progress is real. Flagged ones move to review.
 * If a group fails, the import still works: the library runs its own check after importing.
 */
export function useFreshnessCheck(review: Review, setReview: SetReview) {
  const [sent, setSent] = useState<Record<string, true>>({});
  const [progress, setProgress] = useState({ total: 0, checked: 0, failed: 0 });
  const isMounted = useRef(true);
  const pending = useMemo(
    () => questionsToCheckFreshness(review).filter((question) => !sent[question.text]).slice(0, MAX_CHECKED - Object.keys(sent).length),
    [review, sent],
  );
  const pendingKey = pending.map((question) => question.text).join("\n");

  useEffect(() => {
    isMounted.current = true;
    return () => {
      isMounted.current = false;
    };
  }, []);

  useEffect(() => {
    if (!pending.length) return;
    // Sending the questions is the point of this effect: it follows the questions on screen.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setSent((current) => ({ ...current, ...Object.fromEntries(pending.map((question) => [question.text, true as const])) }));
    setProgress((current) => (current.checked >= current.total ? { total: pending.length, checked: 0, failed: 0 } : { ...current, total: current.total + pending.length }));
    for (const group of freshnessGroups(pending)) {
      void checkGroup(group).then((reasons) => {
        if (!isMounted.current) return;
        setProgress((current) => ({ ...current, checked: current.checked + group.length, failed: current.failed + (reasons ? 0 : group.length) }));
        if (!reasons) return;
        setReview((current) => ({
          ...current,
          freshness: { ...current.freshness, ...Object.fromEntries(group.map((question, index) => [question.text, reasons[index] ?? null])) },
        }));
      });
    }
    // pendingKey stands in for pending: run once per new set of questions.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pendingKey]);

  const isChecking = pending.length > 0 || progress.checked < progress.total;
  return { isChecking, checked: progress.checked, total: Math.max(progress.total, pending.length), failedCount: isChecking ? 0 : progress.failed };
}
