"use client";

import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { EllipsisIcon, PencilIcon, Trash2Icon } from "@/components/icons";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/feedback/badge";
import { Checkbox } from "@/components/ui/inputs/checkbox";
import { ConfirmDialog } from "@/components/ui/dialogs/confirm-dialog";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/popovers/dropdown-menu";
import { formatLongDate } from "@/lib/nights/dates";
import { deleteVenue } from "./actions";
import type { VenueRow } from "./queries";
import { VenueDialog } from "./VenueDialog";

const plural = (count: number, word: string) => `${count} ${word}${count === 1 ? "" : "s"}`;

/** What the played count beside it doesn't say: when the last night was, and any being planned. Empty when there's neither. */
export function venueSummary(venue: VenueRow): string {
  const planned = venue.plannedCount ? `${plural(venue.plannedCount, "night")} planned` : "";
  const played = venue.playedCount ? `Last played ${formatLongDate(venue.lastPlayedOn)}` : "";
  return [played, planned].filter(Boolean).join(", ");
}

type Props = { venue: VenueRow; isSelected: boolean; onSelectedChange: (isSelected: boolean) => void };

/**
 * One venue as a row: a checkbox, its name (which opens Edit), what's happened there and how many nights
 * were played. The menu offers Edit (not while a night there is live) and Delete (only before any night
 * there is live or played, so results keep their venue). Deleting keeps the venue's name on planned nights.
 */
export function VenueItem({ venue, isSelected, onSelectedChange }: Readonly<Props>) {
  const router = useRouter();
  const triggerRef = useRef<HTMLButtonElement>(null);
  const [isConfirmingDelete, setIsConfirmingDelete] = useState(false);
  const canDelete = !venue.isLive && venue.playedCount === 0;

  /** Focus returns to the menu button first, so closing the dialog doesn't land on an item that has gone. */
  const askDelete = () => {
    triggerRef.current?.focus();
    setIsConfirmingDelete(true);
  };

  return (
    <li className={"grid gap-1 bg-white px-3 py-3 min-[860px]:px-4"}>
      <VenueDialog
        venue={venue}
        renderTrigger={(openEdit) => (
          <div className="flex items-center gap-3">
            <Checkbox checked={isSelected} onCheckedChange={onSelectedChange} aria-label={`Select ${venue.name}`} />
            <div className="grid min-w-0 flex-1 gap-0.5">
              <h3 className="flex flex-wrap items-center gap-x-2 gap-y-1 font-semibold wrap-break-word">
                {venue.isLive ? (
                  venue.name
                ) : (
                  <button type="button" onClick={openEdit} className="cursor-pointer rounded-sm text-start underline-offset-3 hover:underline focus-visible:outline-2 focus-visible:outline-(--color-focus-ring)">
                    {venue.name}
                  </button>
                )}
                {venue.isLive && <Badge variant="success">Live now</Badge>}
              </h3>
              {venueSummary(venue) && <p className="text-sm text-ink-600">{venueSummary(venue)}</p>}
            </div>
            <p className="grid shrink-0 text-end leading-tight">
              <span className="font-display text-xl font-extrabold tabular-nums text-ink-900">{venue.playedCount}</span>
              <span className="text-xs text-ink-600">played</span>
            </p>
            <DropdownMenu>
              <DropdownMenuTrigger render={<Button ref={triggerRef} variant="ghost" size="icon-sm" aria-label={`Actions for ${venue.name}`} />}>
                <EllipsisIcon aria-hidden />
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-auto max-w-72">
                {!venue.isLive && (
                  <DropdownMenuItem onClick={openEdit}>
                    <PencilIcon aria-hidden />
                    Edit
                  </DropdownMenuItem>
                )}
                {canDelete && (
                  <DropdownMenuItem variant="destructive" onClick={askDelete}>
                    <Trash2Icon aria-hidden />
                    Delete
                  </DropdownMenuItem>
                )}
                {venue.isLive && <p className="max-w-60 px-2 py-1.5 text-xs text-ink-600">A night here is live, so it can’t be edited or deleted until the night ends.</p>}
                {!venue.isLive && !canDelete && <p className="max-w-60 px-2 py-1.5 text-xs text-ink-600">Quiz nights have been played here, so the venue stays with their results.</p>}
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        )}
      />
      <ConfirmDialog
        open={isConfirmingDelete}
        onOpenChange={setIsConfirmingDelete}
        title={`Delete ${venue.name}?`}
        description="Nights planned here keep the venue name. You can’t undo this."
        confirmLabel="Delete venue"
        onConfirm={async () => {
          const result = await deleteVenue(venue.id);
          if (!result.error) router.refresh();
          return result;
        }}
      />
    </li>
  );
}
