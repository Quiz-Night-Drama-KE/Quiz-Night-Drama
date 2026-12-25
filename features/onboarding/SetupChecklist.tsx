"use client";

import { useEffect, useRef, useTransition } from "react";
import { TeamAvatar } from "@/components/brand/TeamAvatar";
import { Button } from "@/components/ui/button";
import { ImportDialog } from "@/features/import/ImportDialog";
import { NewNightDialog } from "@/features/nights/create/NewNightDialog";
import { InviteForm } from "@/features/users/InviteForm";
import { VenueDialog } from "@/features/venues/VenueDialog";
import type { VenueOption } from "@/lib/venues/options";
import { cn } from "@/lib/utils";
import { dismissSetupChecklist } from "./actions";
import { SetupStep } from "./SetupStep";
import { doneCount, isSetupComplete, SETUP_STEP_COUNT, type SetupState } from "./setup";

export type SetupChecklistProps = {
  state: SetupState;
  venues: VenueOption[];
  /** Only the owner invites people; everyone else is told who to ask. */
  canInvite: boolean;
};

/** A step's button, which opens that step's dialog: primary for the next step to do, a quiet link for the rest. */
function triggerButton(label: string, isNext: boolean) {
  return function StepTrigger(open: () => void) {
    return (
      <Button size="sm" variant={isNext ? "default" : "link"} onClick={open}>
        {label}
      </Button>
    );
  };
}

/**
 * The setup checklist inside the help panel: the four steps, each ticked and struck through when done,
 * otherwise with its own button. Once all four are done it says "You're all set" and is remembered as finished.
 */
export function SetupChecklist({ state, venues, canInvite, footer }: Readonly<SetupChecklistProps & { footer?: React.ReactNode }>) {
  const next = [state.hasVenue, state.hasImport, state.hasTeam, state.hasNight].indexOf(false);
  const steps = [
    { title: "Add your venues", isDone: state.hasVenue, action: <VenueDialog renderTrigger={triggerButton("Add venue", next === 0)} /> },
    { title: "Import past quizzes", isDone: state.hasImport, action: <ImportDialog renderTrigger={triggerButton("Import", next === 1)} /> },
    {
      title: "Invite your team",
      isDone: state.hasTeam,
      action: canInvite ? <InviteForm renderTrigger={triggerButton("Invite", next === 2)} /> : <span className="text-xs text-ink-600">Ask the owner</span>,
    },
    { title: "Add your first night", isDone: state.hasNight, action: <NewNightDialog venues={venues} renderTrigger={triggerButton("Plan", next === 3)} /> },
  ];
  const done = doneCount(state);
  const isAllSet = isSetupComplete(state);
  const [isPending, startTransition] = useTransition();
  const hasRemembered = useRef(false);

  // All four done: remember it once, so "You're all set" shows until closed and never comes back.
  useEffect(() => {
    if (!isAllSet || hasRemembered.current) return;
    hasRemembered.current = true;
    startTransition(async () => {
      await dismissSetupChecklist();
    });
  }, [isAllSet]);

  return (
    <section aria-labelledby="setup-checklist-title" aria-busy={isPending} className="grid gap-3">
      <div className="grid gap-2 pe-9">
        <div className="flex items-baseline justify-between gap-3">
          <h2 id="setup-checklist-title" className="font-display text-lg leading-tight font-extrabold">
            {isAllSet ? "You’re all set!" : "Get set up"}
          </h2>
          <p className="shrink-0 text-sm font-bold text-indigo-700">
            {done} of {SETUP_STEP_COUNT} done
          </p>
        </div>
        <div aria-hidden className="h-1.5 overflow-hidden rounded-pill bg-ink-100">
          <div className="h-full rounded-pill bg-indigo-700 transition-[width]" style={{ width: `${(done / SETUP_STEP_COUNT) * 100}%` }} />
        </div>
      </div>
      {isAllSet && <AllSet />}
      <ol className="divide-y divide-ink-100">
        {steps.map((step) => (
          <SetupStep key={step.title} {...step} />
        ))}
      </ol>
      {footer && <div className="border-t border-ink-200 pt-1">{footer}</div>}
    </section>
  );
}

const CROWD = [
  { avatar: 3, colour: 0 },
  { avatar: 11, colour: 3 },
  { avatar: 0, colour: 2 },
  { avatar: 6, colour: 5 },
  { avatar: 14, colour: 6 },
  { avatar: 8, colour: 1 },
];

function AllSet() {
  return (
    <div className="grid justify-items-center gap-2 py-1 text-center">
      <div aria-hidden className="flex -space-x-2">
        {CROWD.map(({ avatar, colour }, index) => (
          <TeamAvatar key={avatar} avatar={avatar} colour={colour} className={cn("size-11 ring-[2.5px] ring-ink-900", index % 2 && "translate-y-1.5")} />
        ))}
      </div>
      <p className="text-sm text-ink-600">Venues, questions and team are in. Go live from a night’s card when the teams arrive.</p>
    </div>
  );
}
