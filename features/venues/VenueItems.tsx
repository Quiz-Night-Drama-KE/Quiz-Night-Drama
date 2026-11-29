"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { PencilIcon } from "@/components/icons";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import type { ViewMode } from "@/components/ui/view-toggle";
import { FormMessage } from "@/features/auth/FormMessage";
import { formatLongDate } from "@/lib/nights/dates";
import { archiveVenue, restoreVenue } from "./actions";
import type { VenueRow } from "./queries";
import { DeleteButton } from "./VenueDeleteButton";
import { VenueDialog } from "./VenueDialog";

const plural = (count: number, word: string) => `${count} ${word}${count === 1 ? "" : "s"}`;

function playedSummary(venue: VenueRow): string {
  if (!venue.playedCount) return "No nights played here yet";
  return `${plural(venue.playedCount, "night")} played, last on ${formatLongDate(venue.lastPlayedOn)}`;
}

function VenueDetails({ venue }: Readonly<{ venue: VenueRow }>) {
  return (
    <div className="grid min-w-0 flex-1 gap-1.5">
      <h3 className="font-display text-lg font-extrabold break-words">{venue.name}</h3>
      <p className="text-sm text-ink-600">{playedSummary(venue)}</p>
    </div>
  );
}

/** List: one row, details left and actions right. Cards: details on top, actions along the bottom edge. */
const ITEM_LAYOUT = {
  list: { item: "flex flex-wrap items-start justify-between gap-4", actions: "flex flex-wrap gap-2" },
  cards: { item: "flex flex-col gap-4", actions: "mt-auto flex flex-wrap gap-2 border-t border-ink-100 pt-3" },
} as const;

export function ActiveVenue({ venue, view }: Readonly<{ venue: VenueRow; view: ViewMode }>) {
  const layout = ITEM_LAYOUT[view];
  return (
    <li className={`${layout.item} rounded-lg border border-ink-200 bg-white p-4`}>
      <VenueDetails venue={venue} />
      <div className={layout.actions}>
        <VenueDialog
          venue={venue}
          renderTrigger={(open) => (
            <Button variant="outline" size="sm" onClick={open} aria-label={`Edit ${venue.name}`}>
              <PencilIcon aria-hidden />
              Edit
            </Button>
          )}
        />
        <DeleteButton venue={venue} />
        <ConfirmDialog
          trigger={
            <Button variant="destructive" size="sm" aria-label={`Archive ${venue.name}`}>
              Archive
            </Button>
          }
          title={`Archive ${venue.name}?`}
          description="It disappears from the venue picker, but its quiz nights and question history stay. You can restore it any time."
          confirmLabel="Archive venue"
          onConfirm={() => archiveVenue(venue.id)}
        />
      </div>
    </li>
  );
}

export function ArchivedVenue({ venue, view }: Readonly<{ venue: VenueRow; view: ViewMode }>) {
  const layout = ITEM_LAYOUT[view];
  const router = useRouter();
  const [error, setError] = useState("");
  const [isPending, startTransition] = useTransition();
  const restore = () =>
    startTransition(async () => {
      const result = await restoreVenue(venue.id);
      setError(result.error ?? "");
      if (!result.error) router.refresh();
    });
  return (
    <li className="flex flex-col gap-2 rounded-lg border border-ink-200 bg-ink-50 p-4">
      <div className={`${layout.item} flex-1`}>
        <VenueDetails venue={venue} />
        <div className={layout.actions}>
          <Button variant="outline" size="sm" disabled={isPending} onClick={restore} aria-label={`Restore ${venue.name}`}>
            {isPending ? "Restoring…" : "Restore"}
          </Button>
          <DeleteButton venue={venue} />
        </div>
      </div>
      <FormMessage>{error}</FormMessage>
    </li>
  );
}
