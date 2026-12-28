"use client";

import { useEffect, useState } from "react";

export function useCountdown(secondsLeft: number | null, key: string | null): number | null {
  const sourceKey = `${key}:${secondsLeft}`;
  const [source, setSource] = useState(sourceKey);
  const [remaining, setRemaining] = useState(secondsLeft);
  if (sourceKey !== source) {
    setSource(sourceKey);
    setRemaining(secondsLeft);
  }
  const isTicking = remaining !== null && remaining > 0;
  useEffect(() => {
    if (!isTicking) return;
    const timer = setInterval(() => setRemaining((current) => (current === null ? null : Math.max(0, current - 1))), 1000);
    return () => clearInterval(timer);
  }, [isTicking, source]);
  return remaining;
}
