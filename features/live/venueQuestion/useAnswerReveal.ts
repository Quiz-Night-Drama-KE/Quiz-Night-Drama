"use client";

import { useEffect, useState } from "react";

export const ANSWER_REVEAL_MS = 3000;

export type RevealStage = "open" | "revealing" | "revealed";

export function useAnswerReveal(key: string | null, isClosed: boolean): RevealStage {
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
