"use client";

import { CalendarIcon, ChevronLeftIcon, CopyIcon, EllipsisIcon, MapPinIcon, PencilIcon, Trash2Icon } from "@/components/icons";
import Link from "next/link";
import { useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/dialogs/confirm-dialog";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialogs/dialog";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/popovers/dropdown-menu";
import { useDuplicateNight } from "@/features/nights/create/DuplicateNight";
import { NightDetailsForm } from "@/features/nights/create/NightDetailsForm";
import { ReadinessChip } from "@/features/nights/list/nightCardParts";
import { formatLongDate } from "@/lib/nights/dates";
import type { VenueOption } from "@/lib/venues/options";
import { deleteNight, updateNight } from "./actions";
import type { NightPlan } from "./queries";
import { StartNightButton } from "@/features/live/host/StartNightButton";
import { plural } from "@/lib/format/plural";

type NightHeaderProps = { plan: NightPlan; venues: VenueOption[] };

export function NightHeader({ plan, venues }: Readonly<NightHeaderProps>) {
  const [isEditing, setIsEditing] = useState(false);
  const [formKey, setFormKey] = useState(0);
  const [isDeleting, setIsDeleting] = useState(false);
  const menuRef = useRef<HTMLButtonElement>(null);
  const { readiness } = plan;
  const duplicate = useDuplicateNight();
  const questionTotal = plan.rounds.reduce((sum, round) => sum + round.questions.length, 0);

  return (
    // Phones: back link and ⋮ share the top row, then the title, then Go live across the width.
    // Wider: title on the left, ⋮ and Go live together on the right, level with its last line.
    <div className="mb-2 grid grid-cols-[1fr_auto] items-center gap-x-2 gap-y-1.5 min-[641px]:grid-cols-[1fr_auto_auto] min-[641px]:items-end">
      <Link
        href="/nights"
        className="-ml-2 inline-flex min-h-11 w-fit items-center gap-1 rounded-pill px-2 text-sm font-bold text-ink-900 hover:bg-ink-100 min-[641px]:col-span-3"
      >
        <ChevronLeftIcon aria-hidden className="size-4" />
        Nights
      </Link>
      <div className="col-span-2 row-start-2 grid min-w-0 gap-1.5 min-[641px]:col-span-1">
        <h1 className="font-display text-[1.65rem] leading-tight font-extrabold tracking-[-0.01em] wrap-break-word min-[860px]:text-[2rem]">{plan.title}</h1>
        <p className="flex flex-wrap items-center gap-x-4 gap-y-1 text-ink-600">
          <span className="flex items-center gap-1.5">
            <CalendarIcon aria-hidden className="size-4" />
            {formatLongDate(plan.nightDate)}
          </span>
          <span className="flex items-center gap-1.5">
            <MapPinIcon aria-hidden className="size-4" />
            {plan.venue}
          </span>
          {/* With no rounds, the empty state below says so; the chip would only repeat it. */}
          {plan.rounds.length > 0 && <ReadinessChip readiness={readiness} />}
        </p>
      </div>
      {/* One main action, Go live; editing, duplicating and deleting wait behind the ⋮ menu. */}
      <div className="col-start-2 row-start-1 justify-self-end min-[641px]:row-start-2">
        <DropdownMenu>
          <DropdownMenuTrigger render={<Button ref={menuRef} variant="ghost" size="icon" aria-label="More actions for this night" />}>
            <EllipsisIcon aria-hidden />
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-auto">
            <DropdownMenuItem
              onClick={() => {
                setFormKey((key) => key + 1);
                setIsEditing(true);
              }}
            >
              <PencilIcon aria-hidden />
              Edit details
            </DropdownMenuItem>
            {duplicate && (
              <DropdownMenuItem
                onClick={() => {
                  menuRef.current?.focus();
                  duplicate({ id: plan.id, title: plan.title, venue: plan.venue, night_date: plan.nightDate });
                }}
              >
                <CopyIcon aria-hidden />
                Duplicate
              </DropdownMenuItem>
            )}
            <DropdownMenuSeparator />
            <DropdownMenuItem
              variant="destructive"
              onClick={() => {
                menuRef.current?.focus();
                setIsDeleting(true);
              }}
            >
              <Trash2Icon aria-hidden />
              Delete
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
      <div className="col-span-2 row-start-3 mt-2 grid min-[641px]:col-span-1 min-[641px]:col-start-3 min-[641px]:row-start-2 min-[641px]:mt-0">
        <ConfirmDialog
          open={isDeleting}
          onOpenChange={setIsDeleting}
          title={`Delete “${plan.title}”?`}
          description={`This removes the quiz night and its ${plural(questionTotal, "question")}. You can’t undo this.`}
          confirmLabel="Delete quiz night"
          onConfirm={() => deleteNight(plan.id)}
        />
        {/* Hover (or focus) the disabled button to see what's still needed. */}
        <StartNightButton nightId={plan.id} blocker={readiness.blocker} showReason="tooltip" size="default" questionSeconds={plan.questionSeconds} className="max-[640px]:w-full" />
      </div>
      <Dialog open={isEditing} onOpenChange={setIsEditing}>
        <DialogContent>
          <DialogTitle>Edit quiz night details</DialogTitle>
          <NightDetailsForm
            key={formKey}
            action={updateNight.bind(null, plan.id)}
            venues={venues}
            initialValues={{ venue: plan.venue, night_date: plan.nightDate, title: plan.title }}
            submitLabel="Save details"
            pendingLabel="Saving…"
            onSaved={() => setIsEditing(false)}
          />
        </DialogContent>
      </Dialog>
    </div>
  );
}
