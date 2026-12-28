"use client";

import { useState, useSyncExternalStore } from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialogs/dialog";
import { cn } from "@/lib/utils";
import { dismiss, undismiss, useIsDismissed } from "./dismissals";
import {
  LiveScene,
  NightsScene,
  QuestionsScene,
  ReadyScene,
} from "./scenes/TourScenes";

export function tourDismissedKey(userId: string): string {
  return `qnd:welcome-tour-dismissed:${userId}`;
}

export const TOUR_STEPS = [
  {
    title: "Nights",
    body: "Welcome! Every quiz night lives in Nights, coming up or past. Go live from a night’s card.",
    Scene: NightsScene,
  },
  {
    title: "Questions",
    body: "Everything you’ve played or imported, ready to reuse. Questions never repeat at the same venue.",
    Scene: QuestionsScene,
  },
  {
    title: "Going live",
    body: "Put the venue screen on the TV. Teams join on their phones with the game PIN, no app needed.",
    Scene: LiveScene,
  },
  {
    title: "You’re ready",
    body: "Next, four quick steps to get set up. They wait in the help button at the bottom right, so take them at your own pace.",
    Scene: ReadyScene,
  },
] as const;

let replayCount = 0;
const replayListeners = new Set<() => void>();

export function replayTour(userId: string) {
  replayCount += 1;
  undismiss(tourDismissedKey(userId));
  replayListeners.forEach((listener) => listener());
}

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

export function WelcomeTour({ userId }: Readonly<{ userId: string }>) {
  const key = tourDismissedKey(userId);
  const isDismissed = useIsDismissed(key);
  const replays = useReplayCount();
  const close = () => dismiss(key);
  return (
    <Dialog open={!isDismissed} onOpenChange={(open) => !open && close()}>
      <DialogContent className="min-[860px]:w-[min(480px,calc(100vw-1.5rem))]">
        <TourSteps key={replays} onClose={close} />
      </DialogContent>
    </Dialog>
  );
}

function TourSteps({ onClose }: Readonly<{ onClose: () => void }>) {
  const [step, setStep] = useState(0);
  const current = TOUR_STEPS[step];
  const isFirst = step === 0;
  const isLast = step === TOUR_STEPS.length - 1;
  return (
    <div className="grid min-w-0 gap-4">
      <div
        key={step}
        className="grid gap-4 motion-safe:animate-in motion-safe:fade-in-0 motion-safe:slide-in-from-right-2 motion-safe:duration-300"
      >
        <div className="grid gap-1.5 pe-10">
          <DialogTitle>{current.title}</DialogTitle>
          <DialogDescription>{current.body}</DialogDescription>
        </div>
        <current.Scene />
      </div>
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
        <div className="flex items-center gap-2.5">
          <p className="text-sm text-ink-600" aria-live="polite">
            {step + 1} of {TOUR_STEPS.length}
          </p>
          <ol aria-hidden className="flex gap-1.5">
            {TOUR_STEPS.map((tourStep, index) => (
              <li
                key={tourStep.title}
                className={cn(
                  "h-1.5 rounded-pill transition-all duration-300 ease-out",
                  index === step ? "w-5 bg-indigo-700" : "w-1.5 bg-ink-200",
                )}
              />
            ))}
          </ol>
        </div>
        <div className="ms-auto flex gap-2">
          {!isFirst && (
            <Button variant="outline" onClick={() => setStep(step - 1)}>
              Back
            </Button>
          )}
          {isLast ? (
            <Button onClick={onClose}>Get started!</Button>
          ) : (
            <Button onClick={() => setStep(step + 1)}>Next</Button>
          )}
        </div>
      </div>
    </div>
  );
}
