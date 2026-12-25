"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { CircleHelpIcon, ListChecksIcon, LoaderCircleIcon, PlayIcon, XIcon } from "@/components/icons";
import { Button } from "@/components/ui/button";
import { FormMessage } from "@/features/auth/form/FormMessage";
import { cn } from "@/lib/utils";
import { restoreSetupChecklist } from "./actions";
import { quietLinkClass } from "./quietLink";
import { dismiss, useIsDismissed } from "./dismissals";
import { SetupChecklist, type SetupChecklistProps } from "./SetupChecklist";
import { doneCount, isSetupComplete, SETUP_STEP_COUNT } from "./setup";
import { replayTour, tourDismissedKey } from "./WelcomeTour";

/** Closed this visit: the panel stays folded into its button until the next visit (this browser tab's session). */
export const SETUP_LATER_KEY = "qnd:setup-checklist-later";

function closeForSession() {
  try {
    sessionStorage.setItem(SETUP_LATER_KEY, "1");
  } catch {
    // Blocked storage: it just stays closed for this page view.
  }
  dismiss(SETUP_LATER_KEY);
}

function wasClosedThisSession(): boolean {
  try {
    return sessionStorage.getItem(SETUP_LATER_KEY) === "1";
  } catch {
    return false;
  }
}

type HelpButtonProps = {
  userId: string;
  /** The organization's setup, while its checklist is still showing; null once it's hidden. */
  setup: SetupChecklistProps | null;
  className?: string;
};

/**
 * The one floating button in the host app, bottom right: help when the host wants it.
 * It holds the setup checklist (a carousel of steps, with a progress badge) and "Take the tour".
 * While setup is unfinished it opens by itself once the welcome tour closes, once per visit.
 */
export function HelpButton({ userId, setup, className }: Readonly<HelpButtonProps>) {
  const isTourOpen = !useIsDismissed(tourDismissedKey(userId));
  const wasClosed = useIsDismissed(SETUP_LATER_KEY) || (typeof window !== "undefined" && wasClosedThisSession());
  const [choice, setChoice] = useState<boolean | null>(null);
  // Finishing the last step hides the checklist on the server; keep "You're all set" up until it's closed.
  const [finished, setFinished] = useState<SetupChecklistProps | null>(null);
  if (setup && isSetupComplete(setup.state) && finished !== setup) setFinished(setup);
  const shownSetup = setup ?? finished;
  const isOpen = !isTourOpen && (choice ?? (!!shownSetup && !wasClosed));
  const done = shownSetup ? doneCount(shownSetup.state) : 0;
  const router = useRouter();
  const [restoreError, setRestoreError] = useState<string>();
  const [isRestoring, startRestoring] = useTransition();
  // Hidden checklists come back for the whole team; the refresh brings this organization's steps.
  const showChecklist = () =>
    startRestoring(async () => {
      const result = await restoreSetupChecklist();
      if (result.error) return setRestoreError(result.error);
      setRestoreError(undefined);
      router.refresh();
    });
  // The badge shows progress on the closed button only; open, the panel says it.
  const hasBadge = !!shownSetup && done < SETUP_STEP_COUNT && !isOpen;

  const close = () => {
    setChoice(false);
    setFinished(null);
    closeForSession();
  };

  const tourLink = (
    <button
      type="button"
      className={quietLinkClass}
      onClick={() => {
        close();
        replayTour(userId);
      }}
    >
      <PlayIcon aria-hidden />
      Take the tour
    </button>
  );

  return (
    <div className={cn("fixed right-4 z-25 grid justify-items-end gap-3 min-[860px]:right-6", className)}>
      {isOpen && (
        <div
          role="region"
          aria-label="Help"
          className="relative grid max-h-[calc(100dvh-13rem)] w-[min(360px,calc(100vw-2rem))] gap-3 overflow-y-auto overscroll-contain rounded-2xl border-[3px] border-ink-900 bg-white p-4 shadow-[0_5px_0_var(--ink-900)] min-[860px]:max-h-[calc(100dvh-8rem)]"
        >
          <Button variant="ghost" size="icon-sm" aria-label="Close help" className="absolute top-2.5 right-2.5" onClick={close}>
            <XIcon />
          </Button>
          {shownSetup ? (
            <SetupChecklist {...shownSetup} footer={tourLink} />
          ) : (
            <>
              <h2 className="pe-10 font-display text-lg leading-tight font-extrabold">Need a hand?</h2>
              <div className="grid justify-items-start">
                {tourLink}
                <button type="button" onClick={showChecklist} disabled={isRestoring} className={quietLinkClass}>
                  {isRestoring ? <LoaderCircleIcon aria-hidden className="animate-spin" /> : <ListChecksIcon aria-hidden />}
                  Show setup checklist
                </button>
              </div>
              <FormMessage>{restoreError}</FormMessage>
            </>
          )}
        </div>
      )}
      <button
        type="button"
        aria-expanded={isOpen}
        aria-label={hasBadge ? `Help, ${done}/${SETUP_STEP_COUNT} setup steps done` : "Help"}
        onClick={() => (isOpen ? close() : setChoice(true))}
        className="relative grid size-14 place-items-center rounded-full border-[3px] border-ink-900 bg-(--color-action-primary-bg) text-(--color-action-primary-fg) shadow-[0_3px_0_var(--ink-900)] transition-transform hover:scale-105 focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-ink-900"
      >
        {isOpen ? <XIcon aria-hidden className="size-6" /> : <CircleHelpIcon aria-hidden className="size-7" />}
        {hasBadge && (
          <span aria-hidden className="absolute -top-1.5 -left-2 grid h-6 min-w-9 place-items-center rounded-pill border-2 border-ink-900 bg-white px-1 text-xs font-bold text-indigo-700">
            {done}/{SETUP_STEP_COUNT}
          </span>
        )}
      </button>
    </div>
  );
}
