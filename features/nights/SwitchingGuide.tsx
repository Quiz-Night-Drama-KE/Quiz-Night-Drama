"use client";

import { useSyncExternalStore } from "react";
import { Button } from "@/components/ui/button";
import { Notice } from "@/components/ui/notice";
import { DemoNightButton } from "./DemoNightButton";

export const GUIDE_DISMISSED_KEY = "qnd:switching-guide-dismissed";

const WHERE_THINGS_ARE = [
  ["Nights", "every quiz night, coming up or past (imports too). Plan one, then go live from its card."],
  ["Questions", "every question you’ve played or imported, ready to fix and reuse."],
  ["Venue screen", "the big screen. Open it on the TV at the venue."],
  ["Game PIN", "teams join on their phones with it. No app to install."],
  ["Leaderboard", "shown after every question. Ties are split by answer time."],
];

const WHATS_NEW = [
  "Venue memory: questions don’t repeat at a venue.",
  "Strict marking: typed answers must be spelled right, and you can override any mark.",
  "Double points: optionally on the last question.",
];

/** Test hook: forget an in-memory dismissal. */
export function resetGuideForTests() {
  dismissedInMemory = false;
}

const listeners = new Set<() => void>();
/** Remembers a dismissal for this page view even when storage is blocked. */
let dismissedInMemory = false;

function wasDismissed(): boolean {
  if (dismissedInMemory) return true;
  try {
    return localStorage.getItem(GUIDE_DISMISSED_KEY) === "1";
  } catch {
    return false;
  }
}

/** A dismissible quick guide for hosts coming from quiz.com. The dismissal is remembered in this browser only. */
export function SwitchingGuide() {
  // Hidden until the browser has been asked, so a dismissed guide never flashes.
  const isDismissed = useSyncExternalStore(
    (onChange) => {
      listeners.add(onChange);
      return () => listeners.delete(onChange);
    },
    wasDismissed,
    () => true,
  );
  if (isDismissed) return null;

  const dismiss = () => {
    dismissedInMemory = true;
    try {
      localStorage.setItem(GUIDE_DISMISSED_KEY, "1");
    } catch {
      // Private browsing or blocked storage: it shows again on the next visit.
    }
    listeners.forEach((listener) => listener());
  };

  return (
    <Notice
      title="Coming from quiz.com?"
      action={
        <div className="flex flex-wrap items-center gap-2 pt-1">
          <DemoNightButton />
          <Button variant="outline" onClick={dismiss}>
            Dismiss
          </Button>
        </div>
      }
    >
      <div className="grid gap-3 min-[700px]:grid-cols-2">
        <div className="grid gap-1">
          <p className="font-bold text-ink-900">Where things are</p>
          <ul className="grid gap-0.5">
            {WHERE_THINGS_ARE.map(([name, what]) => (
              <li key={name}>
                <b>{name}:</b> {what}
              </li>
            ))}
          </ul>
        </div>
        <div className="grid content-start gap-1">
          <p className="font-bold text-ink-900">What’s new</p>
          <ul className="grid gap-0.5">
            {WHATS_NEW.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
          <p className="mt-1">Not sure where to start? Try the demo night: two short Kenyan rounds, ready to go live.</p>
        </div>
      </div>
    </Notice>
  );
}
