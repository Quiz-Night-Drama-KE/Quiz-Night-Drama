"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { DemoNightButton } from "@/features/nights/DemoNightButton";
import { cn } from "@/lib/utils";
import { dismiss, useIsDismissed } from "./dismissals";

/** Kept from the old "Coming from quiz.com?" guide, so hosts who closed that don't see this. */
export const TOUR_DISMISSED_KEY = "qnd:switching-guide-dismissed";

/** One idea per step, in the order a host meets them. */
export const TOUR_STEPS = [
  {
    title: "Nights",
    body: "Every quiz night lives here, coming up or past, imports too. Plan one, then go live from its card.",
  },
  {
    title: "Questions",
    body: "Every question you’ve played or imported, ready to fix and reuse. Questions never repeat at the same venue.",
  },
  {
    title: "Going live",
    body: "Open the venue screen on the TV. Teams join on their phones with the game PIN, no app to install.",
  },
  {
    title: "Scoring",
    body: "The leaderboard shows after every question, and ties go to the faster team. Typed answers must be spelled right, and you can change any mark.",
  },
  {
    title: "You’re ready",
    body: "Try the demo night: two short Kenyan rounds, ready to go live. Or plan your own from the Create button.",
  },
] as const;

/**
 * First-run welcome on Nights: a small offer to take the tour or skip it. The tour runs step by
 * step in the same card, never as a pop-up, and each page keeps its own tip for later.
 */
export function WelcomeTour() {
  const isDismissed = useIsDismissed(TOUR_DISMISSED_KEY);
  const [step, setStep] = useState<number | null>(null);
  if (isDismissed) return null;

  const close = () => dismiss(TOUR_DISMISSED_KEY);

  if (step === null) {
    return (
      <section aria-labelledby="welcome-tour-title" className="mb-4 flex flex-wrap items-center gap-x-4 gap-y-2 rounded-md border border-cyan-200 bg-cyan-50 px-4 py-3">
        <div className="grid flex-1 basis-64 gap-0.5">
          <h2 id="welcome-tour-title" className="font-bold text-ink-900">
            New here, or coming from quiz.com?
          </h2>
          <p className="text-[0.92rem] text-ink-700">A quick tour shows where everything is. It takes under a minute.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button size="sm" onClick={() => setStep(0)}>
            Take the tour
          </Button>
          <Button variant="ghost" size="sm" onClick={close}>
            Skip
          </Button>
        </div>
      </section>
    );
  }

  const current = TOUR_STEPS[step];
  const isLast = step === TOUR_STEPS.length - 1;
  return (
    <section aria-labelledby="welcome-tour-step" aria-roledescription="tour" className="mb-4 grid gap-3 rounded-md border border-cyan-200 bg-cyan-50 px-4 py-3">
      <div className="flex items-center justify-between gap-3">
        <p className="text-sm text-ink-600" aria-live="polite">
          Step {step + 1} of {TOUR_STEPS.length}
        </p>
        <ol aria-hidden className="flex gap-1.5">
          {TOUR_STEPS.map((tourStep, index) => (
            <li key={tourStep.title} className={cn("h-1.5 rounded-pill transition-all duration-300 ease-out", index === step ? "w-5 bg-indigo-700" : "w-1.5 bg-cyan-200")} />
          ))}
        </ol>
      </div>
      <div key={step} className="grid max-w-[65ch] gap-1 motion-safe:animate-in motion-safe:fade-in-0 motion-safe:slide-in-from-right-2 motion-safe:duration-300">
        <h2 id="welcome-tour-step" className="font-bold text-ink-900">
          {current.title}
        </h2>
        <p className="text-[0.92rem] text-ink-700">{current.body}</p>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        {step > 0 && (
          <Button variant="outline" size="sm" onClick={() => setStep(step - 1)}>
            Back
          </Button>
        )}
        {isLast ? (
          <>
            <DemoNightButton variant="default" size="sm" />
            <Button variant="outline" size="sm" onClick={close}>
              Finish
            </Button>
          </>
        ) : (
          <Button size="sm" onClick={() => setStep(step + 1)}>
            Next
          </Button>
        )}
        {!isLast && (
          <Button variant="ghost" size="sm" className="ms-auto" onClick={close}>
            Skip tour
          </Button>
        )}
      </div>
    </section>
  );
}
