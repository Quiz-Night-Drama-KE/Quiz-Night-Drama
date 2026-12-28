"use client";

import { useSyncExternalStore } from "react";

export type ReviewRequest = { id: number; roundId: string | null };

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
