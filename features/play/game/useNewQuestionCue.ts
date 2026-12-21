"use client";

import { useEffect, useRef, useState } from "react";

/**
 * Notices when a new question appears on a team's phone: vibrates and returns the new question's id
 * to highlight. There's no sound: quiz nights are loud, so a chime wouldn't be heard.
 * questionIds is null until the phone has loaded the game, so the first load sets the baseline.
 */
export function useNewQuestionCue(questionIds: string[] | null) {
  const seen = useRef<Set<string> | null>(null);
  const [newestId, setNewestId] = useState<string | null>(null);

  const key = questionIds === null ? null : questionIds.join(",");
  useEffect(() => {
    if (key === null) return;
    const ids = key ? key.split(",") : [];
    if (seen.current === null) {
      // The first load isn't news: don't cue for questions already on screen.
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
