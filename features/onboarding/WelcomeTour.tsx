"use client";

import { useState, useSyncExternalStore } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialogs/dialog";
import { cn } from "@/lib/utils";
import { dismiss, undismiss, useIsDismissed } from "./dismissals";

/**
 * Remembered per account, so every new account sees the tour once, even in a browser
 * where someone else already closed it.
 */
export function tourDismissedKey(userId: string): string {
  return `qnd:welcome-tour-dismissed:${userId}`;
}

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
    body: "Plan your first quiz night from the Create button: add its details, build the rounds, then go live from its card.",
  },
] as const;

/** Counts "Take the tour" requests from the account menu, so each one starts the tour afresh at step 1. */
let replayCount = 0;
const replayListeners = new Set<() => void>();

/** Opens the tour again at its first step (the account menu's "Take the tour"). */
export function replayTour(userId: string) {
  replayCount += 1;
  undismiss(tourDismissedKey(userId));
  replayListeners.forEach((listener) => listener());
}

/** Test hook: forget earlier replays. */
export function resetTourForTests() {
  replayCount = 0;
}

function useReplayCount(): number {
  return useSyncExternalStore(
    (onChange) => {
      replayListeners.add(onChange);
      return () => {
        replayListeners.delete(onChange);
      };
    },
    () => replayCount,
    () => 0,
  );
}

/**
 * The welcome tour: a pop-up that opens once for a new host, offering the tour or a skip.
 * Closing it any way (Skip, Finish, X, Escape) remembers the choice; the account menu replays it.
 */
export function WelcomeTour({ userId }: Readonly<{ userId: string }>) {
  const key = tourDismissedKey(userId);
  const isDismissed = useIsDismissed(key);
  const replays = useReplayCount();
  const close = () => dismiss(key);
  return (
    <Dialog open={!isDismissed} onOpenChange={(open) => !open && close()}>
      <DialogContent className="min-[860px]:w-[min(480px,calc(100vw-1.5rem))]">
        {/* A replay remounts the steps, so it starts at step 1 instead of the offer. */}
        <TourSteps key={replays} startAtFirstStep={replays > 0} onClose={close} />
      </DialogContent>
    </Dialog>
  );
}

function TourSteps({ startAtFirstStep, onClose }: Readonly<{ startAtFirstStep: boolean; onClose: () => void }>) {
  const [step, setStep] = useState<number | null>(startAtFirstStep ? 0 : null);

  if (step === null) {
    return (
      <div className="grid gap-4 pe-8">
        <div className="grid gap-1.5">
          <DialogTitle>Welcome to Quiz Night Drama</DialogTitle>
          <DialogDescription>New here, or coming from quiz.com? A quick tour shows where everything is. It takes under a minute.</DialogDescription>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button onClick={() => setStep(0)}>Take the tour</Button>
          <Button variant="ghost" onClick={onClose}>
            Skip
          </Button>
        </div>
      </div>
    );
  }

  const current = TOUR_STEPS[step];
  const isLast = step === TOUR_STEPS.length - 1;
  return (
    <div className="grid gap-4">
      <div className="flex items-center gap-3 pe-10">
        <p className="text-sm text-ink-600" aria-live="polite">
          Step {step + 1} of {TOUR_STEPS.length}
        </p>
        <ol aria-hidden className="flex gap-1.5">
          {TOUR_STEPS.map((tourStep, index) => (
            <li key={tourStep.title} className={cn("h-1.5 rounded-pill transition-all duration-300 ease-out", index === step ? "w-5 bg-indigo-700" : "w-1.5 bg-ink-200")} />
          ))}
        </ol>
      </div>
      <div key={step} className="grid gap-1.5 motion-safe:animate-in motion-safe:fade-in-0 motion-safe:slide-in-from-right-2 motion-safe:duration-300">
        <DialogTitle>{current.title}</DialogTitle>
        <DialogDescription>{current.body}</DialogDescription>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        {step > 0 && (
          <Button variant="outline" onClick={() => setStep(step - 1)}>
            Back
          </Button>
        )}
        {isLast ? (
          <Button onClick={onClose}>Finish</Button>
        ) : (
          <Button onClick={() => setStep(step + 1)}>Next</Button>
        )}
        {!isLast && (
          <Button variant="ghost" className="ms-auto" onClick={onClose}>
            Skip tour
          </Button>
        )}
      </div>
    </div>
  );
}
