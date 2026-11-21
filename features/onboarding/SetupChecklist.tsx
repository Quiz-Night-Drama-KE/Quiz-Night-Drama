"use client";

import { useState, useTransition } from "react";
import { CheckIcon } from "@/components/icons";
import { Button } from "@/components/ui/button";
import { FormMessage } from "@/features/auth/FormMessage";
import { ImportDialog } from "@/features/import/ImportDialog";
import { NewNightDialog } from "@/features/nights/NewNightDialog";
import { InviteForm } from "@/features/users/InviteForm";
import { VenueDialog } from "@/features/venues/VenueDialog";
import type { VenueOption } from "@/lib/venues/options";
import { dismissSetupChecklist } from "./actions";
import { doneCount, SETUP_STEP_COUNT, type SetupState } from "./setup";

type StepProps = { number: number; title: string; why: string; isDone: boolean; action: React.ReactNode };

function Step({ number, title, why, isDone, action }: Readonly<StepProps>) {
  return (
    <li className="flex flex-wrap items-center gap-x-4 gap-y-2 py-3 first:pt-0 last:pb-0">
      <span
        aria-hidden
        className={
          isDone
            ? "grid size-9 shrink-0 place-items-center rounded-full bg-success-bg text-success"
            : "grid size-9 shrink-0 place-items-center rounded-full bg-indigo-50 font-display font-extrabold text-indigo-700"
        }
      >
        {isDone ? <CheckIcon className="size-5" /> : number}
      </span>
      <div className="grid min-w-48 flex-1 gap-0.5">
        <h3 className="font-display text-lg leading-tight font-extrabold">{title}</h3>
        <p className="text-ink-600">{why}</p>
      </div>
      {isDone ? (
        <span className="inline-flex min-h-11 items-center gap-1.5 font-bold text-success">
          <CheckIcon aria-hidden className="size-4.5" />
          Done
        </span>
      ) : (
        action
      )}
    </li>
  );
}

type SetupChecklistProps = {
  state: SetupState;
  venues: VenueOption[];
  /** Only the owner invites people; everyone else is told who to ask. */
  canInvite: boolean;
};

/** What a new organization sees on Plan until it's set up: venues, past quizzes, the team, a first night. */
export function SetupChecklist({ state, venues, canInvite }: Readonly<SetupChecklistProps>) {
  const [isHidden, setIsHidden] = useState(false);
  const [error, setError] = useState<string>();
  const [isPending, startTransition] = useTransition();
  if (isHidden) return null;

  const hide = () =>
    startTransition(async () => {
      const result = await dismissSetupChecklist();
      if (result.error) return setError(result.error);
      setIsHidden(true);
    });

  const done = doneCount(state);
  return (
    <section aria-labelledby="setup-heading" className="mb-6 grid gap-4 rounded-lg border border-ink-200 bg-white p-4 min-[860px]:p-5">
      <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-2">
        <div className="grid gap-1">
          <h2 id="setup-heading" className="font-display text-xl font-extrabold">
            Get set up
          </h2>
          <p className="text-ink-600">Four quick steps to be ready for your first quiz night.</p>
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
        <Step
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
        <Step
          number={2}
          title="Import past quizzes"
          why="Bring in your old quizzes from MyQuiz or a spreadsheet, so you can reuse their questions."
          isDone={state.hasImport}
          action={<ImportDialog renderTrigger={(open) => <Button variant="outline" onClick={open}>Import quizzes</Button>} />}
        />
        <Step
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
        <Step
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
      <div>
        <Button variant="ghost" size="sm" onClick={hide} disabled={isPending} className="-ml-3 pointer-coarse:min-h-11">
          Hide checklist
        </Button>
      </div>
    </section>
  );
}
