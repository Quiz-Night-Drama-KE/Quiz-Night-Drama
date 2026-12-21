"use client";

import { useEffect, useState } from "react";

/** How long the drumroll plays between a question closing and its answer appearing. */
export const ANSWER_REVEAL_MS = 3000;

export type RevealStage = "open" | "revealing" | "revealed";

/**
 * Adds a short suspense before an answer: when the question with `key` closes, the stage is
 * "revealing" for ANSWER_REVEAL_MS, then "revealed". A screen that first sees the question already
 * closed (opened or reloaded late) skips straight to "revealed" rather than replaying the drumroll.
 */
export function useAnswerReveal(key: string | null, isClosed: boolean): RevealStage {
  // Whether this question was already closed when this screen first saw it.
  const [firstSeen, setFirstSeen] = useState({ key, closed: isClosed });
  if (firstSeen.key !== key) setFirstSeen({ key, closed: isClosed });
  const skipsDrumroll = firstSeen.key === key ? firstSeen.closed : isClosed;

  const [revealedKey, setRevealedKey] = useState<string | null>(null);
  useEffect(() => {
    if (!isClosed || skipsDrumroll) return;
    const timer = setTimeout(() => setRevealedKey(key), ANSWER_REVEAL_MS);
    return () => clearTimeout(timer);
  }, [key, isClosed, skipsDrumroll]);

  if (!isClosed) return "open";
  if (skipsDrumroll || revealedKey === key) return "revealed";
  return "revealing";
}
