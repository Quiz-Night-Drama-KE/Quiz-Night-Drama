"use client";

import { useSyncExternalStore } from "react";

/** One ask to open the review window: on one round's questions, or on all of them (roundId null). */
export type ReviewRequest = { id: number; roundId: string | null };

/**
 * Lets a round open the review window (its Review button, or right after AI filled it), even though
 * the window lives in another part of the page. Each request has a new id, so each opens it once.
 */
let current: ReviewRequest = { id: 0, roundId: null };
const listeners = new Set<() => void>();

export function requestReview(roundId: string | null = null): void {
  current = { id: current.id + 1, roundId };
  listeners.forEach((listener) => listener());
}

const NONE: ReviewRequest = { id: 0, roundId: null };

export function useReviewRequest(): ReviewRequest {
  return useSyncExternalStore(
    (onChange) => {
      listeners.add(onChange);
      return () => listeners.delete(onChange);
    },
    () => current,
    () => NONE,
  );
}
