"use client";

import { useEffect, useState } from "react";
import { StepChecklist } from "@/components/ui/feedback/step-checklist";
import type { FillProgress } from "./fillProgress";

/** The fill's checklist, with the seconds AI has been writing ticking on its step. */
export function FillRunning({ progress }: Readonly<{ progress: FillProgress }>) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!progress.writingSince) return;
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, [progress.writingSince]);
  const seconds = progress.writingSince ? Math.max(0, Math.round((now - progress.writingSince) / 1000)) : 0;
  const steps = progress.steps.map((step) => (step.key === "write" && step.status === "running" ? { ...step, detail: `${seconds} s` } : step));
  return (
    <div className="grid gap-2">
      <StepChecklist title={progress.heading} steps={steps} />
      <p className="text-sm text-ink-600">This usually takes under a minute. You can close this window: the questions open for review when they’re ready.</p>
    </div>
  );
}
