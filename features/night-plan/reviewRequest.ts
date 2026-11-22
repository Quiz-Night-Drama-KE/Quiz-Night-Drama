"use client";

import { useSyncExternalStore } from "react";

/**
 * Lets the rounds ask the review window to open (right after AI added questions), even though the
 * window lives in another part of the page. The request is a counter: each ask opens it once.
 */
let requests = 0;
const listeners = new Set<() => void>();

export function requestReview(): void {
  requests += 1;
  listeners.forEach((listener) => listener());
}

export function useReviewRequests(): number {
  return useSyncExternalStore(
    (onChange) => {
      listeners.add(onChange);
      return () => listeners.delete(onChange);
    },
    () => requests,
    () => 0,
  );
}
