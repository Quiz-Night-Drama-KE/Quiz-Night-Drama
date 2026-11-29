"use client";

import { Trash2Icon } from "@/components/icons";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { Tooltip } from "@/components/ui/tooltip";
import { deleteVenue } from "./actions";
import type { VenueRow } from "./queries";

/** Why a venue can't be deleted: quiz nights (drafts included) use it, so their history would break. */
export function deleteBlocker(venue: Pick<VenueRow, "nightCount">): string {
  if (venue.nightCount === 0) return "";
  const nights = `${venue.nightCount} quiz night${venue.nightCount === 1 ? " uses" : "s use"}`;
  return `${nights} this venue, so it can’t be deleted. Archive it instead to hide it from the venue picker.`;
}

/** Always shown, so it's never a mystery: disabled with the reason in a tooltip when nights use the venue. */
export function DeleteButton({ venue }: Readonly<{ venue: VenueRow }>) {
  const blocker = deleteBlocker(venue);
  if (blocker) {
    return (
      <Tooltip content={blocker}>
        <Button variant="destructive" size="sm" disabled aria-label={`Delete ${venue.name}`} aria-describedby={`${venue.id}-delete-blocker`}>
          <Trash2Icon aria-hidden />
          Delete
        </Button>
        <span id={`${venue.id}-delete-blocker`} className="sr-only">
          {blocker}
        </span>
      </Tooltip>
    );
  }
  return (
    <ConfirmDialog
      trigger={
        <Button variant="destructive" size="sm" aria-label={`Delete ${venue.name}`}>
          <Trash2Icon aria-hidden />
          Delete
        </Button>
      }
      title={`Delete ${venue.name}?`}
      description="No quiz night has used this venue, so nothing else changes. You can’t undo this."
      confirmLabel="Delete venue"
      onConfirm={() => deleteVenue(venue.id)}
    />
  );
}
