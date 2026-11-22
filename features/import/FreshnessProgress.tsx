"use client";

import { useEffect, useState } from "react";
import { Progress } from "@/components/ui/progress";
import { plural } from "./review";

/** Roughly how long AI takes: a few seconds to start, then a little per question (50 questions ≈ 15s). */
export function expectedCheckMs(questionCount: number): number {
  return 3000 + questionCount * 250;
}

/** Where the bar sits after `elapsedMs`: steady towards 90%, then creeping, never full until AI answers. */
export function estimatedPercent(elapsedMs: number, expectedMs: number): number {
  const share = elapsedMs / expectedMs;
  if (share <= 1) return Math.round(share * 90);
  return Math.min(98, Math.round(90 + 8 * (1 - Math.exp(-(share - 1)))));
}

/**
 * The out-of-date check is one AI request, so there's no true progress to report.
 * This bar estimates it from the question count, so the wait feels finite instead of an open-ended spinner.
 */
export function FreshnessProgress({ questionCount }: Readonly<{ questionCount: number }>) {
  const [elapsedMs, setElapsedMs] = useState(0);

  useEffect(() => {
    const startedAt = Date.now();
    const timer = setInterval(() => setElapsedMs(Date.now() - startedAt), 200);
    return () => clearInterval(timer);
  }, []);

  const percent = estimatedPercent(elapsedMs, expectedCheckMs(questionCount));
  return (
    <div className="grid gap-1.5 rounded-md border border-ink-200 bg-ink-50 px-3 py-2.5">
      <div className="flex items-baseline justify-between gap-3 text-sm">
        <span className="font-bold text-ink-900">AI is checking {plural(questionCount, "question")} for out-of-date answers</span>
        <span aria-hidden className="tabular-nums text-ink-600">{percent}%</span>
      </div>
      <Progress aria-label="Out-of-date check" value={percent} className="**:data-[slot=progress-indicator]:bg-cyan-500 **:data-[slot=progress-indicator]:transition-[width] **:data-[slot=progress-indicator]:duration-200" />
      <span className="text-xs text-ink-600">Usually takes about {Math.round(expectedCheckMs(questionCount) / 1000)} seconds. Questions it flags move to review.</span>
    </div>
  );
}
