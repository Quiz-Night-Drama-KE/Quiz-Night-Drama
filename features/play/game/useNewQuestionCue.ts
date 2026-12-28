"use client";

import { useEffect, useRef, useState } from "react";

export function useNewQuestionCue(questionIds: string[] | null) {
  const seen = useRef<Set<string> | null>(null);
  const [newestId, setNewestId] = useState<string | null>(null);

  const key = questionIds === null ? null : questionIds.join(",");
  useEffect(() => {
    if (key === null) return;
    const ids = key ? key.split(",") : [];
    if (seen.current === null) {
      seen.current = new Set(ids);
      return;
    }
    const fresh = ids.filter((id) => !seen.current?.has(id));
    ids.forEach((id) => seen.current?.add(id));
    if (!fresh.length) return;
    setNewestId(fresh.at(-1) ?? null);
    navigator.vibrate?.(200);
  }, [key]);

  return { newestId };
}
