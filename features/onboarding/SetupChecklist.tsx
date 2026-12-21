"use client";

import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialogs/dialog";
import { FormMessage } from "@/features/auth/form/FormMessage";
import { ImportDialog } from "@/features/import/ImportDialog";
import { NewNightDialog } from "@/features/nights/create/NewNightDialog";
import { InviteForm } from "@/features/users/InviteForm";
import { VenueDialog } from "@/features/venues/VenueDialog";
import type { VenueOption } from "@/lib/venues/options";
import { dismissSetupChecklist } from "./actions";
import { SetupStep } from "./SetupStep";
import { dismiss, useIsDismissed } from "./dismissals";
import { doneCount, SETUP_STEP_COUNT, type SetupState } from "./setup";
import { tourDismissedKey } from "./WelcomeTour";

/** "Later" closes the checklist until the next visit (this browser tab's session). */
export const SETUP_LATER_KEY = "qnd:setup-checklist-later";

function closeForSession() {
  try {
    sessionStorage.setItem(SETUP_LATER_KEY, "1");
  } catch {
    // Blocked storage: it just closes for this page view.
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

type SetupChecklistProps = {
  state: SetupState;
  venues: VenueOption[];
  /** Only the owner invites people; everyone else is told who to ask. */
  canInvite: boolean;
  /** Waits for this account's welcome tour to close before opening. */
  userId: string;
};

/**
 * A pop-up for a new organization on Nights until it's set up: venues, past quizzes, the team, a first night.
 * It waits for the welcome tour to be closed. "Later" closes it until the next visit; "Hide checklist" for good.
 */
export function SetupChecklist({ state, venues, canInvite, userId }: Readonly<SetupChecklistProps>) {
  const isTourOpen = !useIsDismissed(tourDismissedKey(userId));
  const isLater = useIsDismissed(SETUP_LATER_KEY) || (typeof window !== "undefined" && wasClosedThisSession());
  const [isHidden, setIsHidden] = useState(false);
  const [error, setError] = useState<string>();
  const [isPending, startTransition] = useTransition();
  if (isHidden || isTourOpen) return null;

  const hide = () =>
    startTransition(async () => {
      const result = await dismissSetupChecklist();
      if (result.error) return setError(result.error);
      setIsHidden(true);
    });

  const done = doneCount(state);
  return (
    <Dialog open={!isLater} onOpenChange={(open) => !open && closeForSession()}>
      <DialogContent className="grid gap-4 min-[860px]:w-[min(640px,calc(100vw-1.5rem))]">
      <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-2 pe-8">
        <div className="grid gap-1">
          <DialogTitle>Get set up</DialogTitle>
          <DialogDescription>Four quick steps to be ready for your first quiz night.</DialogDescription>
        </div>
        <p className="font-bold text-ink-900">
          <span className="sr-only">Progress: </span>
          {done} of {SETUP_STEP_COUNT} done
        </p>
      </div>
      <div aria-hidden className="h-2 overflow-hidden rounded-pill bg-ink-100">
        <div className="h-full rounded-pill bg-indigo-700 transition-[width]" style={{ width: `${(done / SETUP_STEP_COUNT) * 100}%` }} />
      </div>
      <ol className="divide-y divide-ink-200">
        <SetupStep
          number={1}
          title="Add your venues"
          why="Save the places you run quizzes, then pick one for each night."
          isDone={state.hasVenue}
          action={
            <VenueDialog
              renderTrigger={(open) => (
                <Button variant="outline" onClick={open}>
                  Add venue
                </Button>
              )}
            />
          }
        />
        <SetupStep
          number={2}
          title="Import past quizzes"
          why="Bring in your old quizzes from Quiz.com or a spreadsheet, so you can reuse their questions."
          isDone={state.hasImport}
          action={<ImportDialog renderTrigger={(open) => <Button variant="outline" onClick={open}>Import quizzes</Button>} />}
        />
        <SetupStep
          number={3}
          title="Invite your team"
          why="Add the admins who plan and run nights with you."
          isDone={state.hasTeam}
          action={
            canInvite ? (
              <InviteForm
                renderTrigger={(open) => (
                  <Button variant="outline" onClick={open}>
                    Invite teammate
                  </Button>
                )}
              />
            ) : (
              <p className="max-w-56 text-sm text-ink-600">Ask your organization’s owner to invite people.</p>
            )
          }
        />
        <SetupStep
          number={4}
          title="Plan your first night"
          why="Add its details, then build rounds from your questions."
          isDone={state.hasNight}
          action={
            <NewNightDialog
              venues={venues}
              renderTrigger={(open) => (
                <Button variant="outline" onClick={open}>
                  Plan a night
                </Button>
              )}
            />
          }
        />
      </ol>
      <FormMessage>{error}</FormMessage>
      <div className="flex flex-wrap gap-2">
        <Button onClick={closeForSession}>Later</Button>
        <Button variant="ghost" onClick={hide} disabled={isPending}>
          Hide checklist
        </Button>
      </div>
      </DialogContent>
    </Dialog>
  );
}
