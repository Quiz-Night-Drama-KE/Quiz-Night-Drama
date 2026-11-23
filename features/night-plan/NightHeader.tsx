"use client";

import { CalendarIcon, ChevronLeftIcon, ListChecksIcon, MapPinIcon, PencilIcon, Trash2Icon } from "@/components/icons";
import Link from "next/link";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { NightDetailsForm } from "@/features/nights/NightDetailsForm";
import { formatLongDate } from "@/lib/nights/dates";
import type { VenueOption } from "@/lib/venues/options";
import { deleteNight, updateNight } from "./actions";
import type { NightPlan } from "./queries";
import { StartNightButton } from "@/features/live/StartNightButton";

type NightHeaderProps = { plan: NightPlan; venues: VenueOption[] };

export function NightHeader({ plan, venues }: Readonly<NightHeaderProps>) {
  const [isEditing, setIsEditing] = useState(false);
  const [formKey, setFormKey] = useState(0);
  const { readiness } = plan;
  const questionTotal = plan.rounds.reduce((sum, round) => sum + round.questions.length, 0);

  return (
    <div className="mb-2 flex flex-wrap items-start justify-between gap-4 min-[860px]:items-end">
      <div className="grid gap-1.5">
        <Link
          href="/plan"
          className="-ml-2 inline-flex min-h-11 w-fit items-center gap-1 rounded-pill px-2 text-sm font-bold text-ink-900 hover:bg-ink-100"
        >
          <ChevronLeftIcon aria-hidden className="size-4" />
          Quiz nights
        </Link>
        <h1 className="font-display text-[1.65rem] leading-tight font-extrabold tracking-[-0.01em] min-[860px]:text-[2rem]">{plan.title}</h1>
        <p className="flex flex-wrap gap-x-4 gap-y-1 text-ink-600">
          <span className="flex items-center gap-1.5">
            <CalendarIcon aria-hidden className="size-4" />
            {formatLongDate(plan.nightDate)}
          </span>
          <span className="flex items-center gap-1.5">
            <MapPinIcon aria-hidden className="size-4" />
            {plan.venue}
          </span>
          <span className="flex items-center gap-1.5">
            <ListChecksIcon aria-hidden className="size-4" />
            {questionTotal} of {readiness.plannedCount} question{readiness.plannedCount === 1 ? "" : "s"}
          </span>
        </p>
      </div>
      <div className="flex flex-wrap gap-2">
        <Button
          variant="outline"
          onClick={() => {
            setFormKey((key) => key + 1);
            setIsEditing(true);
          }}
        >
          <PencilIcon aria-hidden />
          Edit details
        </Button>
        <ConfirmDialog
          trigger={
            <Button variant="destructive">
              <Trash2Icon aria-hidden />
              Delete
            </Button>
          }
          title={`Delete “${plan.title}”?`}
          description={`This removes the quiz night and its ${questionTotal} question${questionTotal === 1 ? "" : "s"}. You can’t undo this.`}
          confirmLabel="Delete quiz night"
          onConfirm={() => deleteNight(plan.id)}
        />
        {/* Hover (or focus) the disabled button to see what's still needed. */}
        <StartNightButton nightId={plan.id} blocker={readiness.blocker} showReason="tooltip" size="default" />
      </div>
      <Dialog open={isEditing} onOpenChange={setIsEditing}>
        <DialogContent>
          <DialogTitle>Edit quiz night details</DialogTitle>
          <NightDetailsForm
            key={formKey}
            action={updateNight.bind(null, plan.id)}
            venues={venues}
            initialValues={{ venue: plan.venue, night_date: plan.nightDate, title: plan.title, question_seconds: String(plan.questionSeconds), final_bonus: plan.finalBonus ? "on" : "" }}
            submitLabel="Save details"
            pendingLabel="Saving…"
            onSaved={() => setIsEditing(false)}
          />
        </DialogContent>
      </Dialog>
    </div>
  );
}
