"use client";

import { useRouter } from "next/navigation";
import { useRef, useState, useTransition } from "react";
import { ArchiveIcon, EllipsisIcon, PencilIcon, RestoreIcon, Trash2Icon } from "@/components/icons";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/feedback/badge";
import { Checkbox } from "@/components/ui/inputs/checkbox";
import { ConfirmDialog } from "@/components/ui/dialogs/confirm-dialog";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/popovers/dropdown-menu";
import { FormMessage } from "@/features/auth/form/FormMessage";
import { cn } from "@/lib/utils";
import { formatLongDate } from "@/lib/nights/dates";
import { archiveVenue, deleteVenue, restoreVenue } from "./actions";
import type { VenueRow } from "./queries";
import { VenueDialog } from "./VenueDialog";

const plural = (count: number, word: string) => `${count} ${word}${count === 1 ? "" : "s"}`;

/** What's happened here: played nights and the last one, then any being planned. */
export function venueSummary(venue: VenueRow): string {
  const planned = venue.plannedCount ? `${plural(venue.plannedCount, "night")} planned` : "";
  if (!venue.playedCount) return planned ? `${planned}, none played yet` : "No nights here yet";
  const played = `Last played ${formatLongDate(venue.lastPlayedOn)}`;
  return planned ? `${played}, ${planned}` : played;
}

type Props = { venue: VenueRow; isSelected: boolean; onSelectedChange: (isSelected: boolean) => void };

/**
 * One venue as a row: a checkbox, its name (which opens Edit), what's happened there and how many nights
 * were played. The menu offers only what works now: Archive for a venue nights use, Delete for one they
 * don't, and none of these, nor Edit, while a night there is live.
 */
export function VenueItem({ venue, isSelected, onSelectedChange }: Readonly<Props>) {
  const router = useRouter();
  const triggerRef = useRef<HTMLButtonElement>(null);
  const [isConfirmingDelete, setIsConfirmingDelete] = useState(false);
  const [problem, setProblem] = useState("");
  const [isWorking, startWork] = useTransition();
  const isArchived = !!venue.archivedAt;
  const canDelete = venue.nightCount === 0;
  const canArchive = !isArchived && !canDelete && !venue.isLive;

  const run = (action: (venueId: string) => Promise<{ error?: string }>) => () =>
    startWork(async () => {
      const result = await action(venue.id);
      setProblem(result.error ?? "");
      if (!result.error) router.refresh();
    });
  /** Focus returns to the menu button first, so closing the dialog doesn't land on an item that has gone. */
  const askDelete = () => {
    triggerRef.current?.focus();
    setIsConfirmingDelete(true);
  };

  return (
    <li className={cn("grid gap-1 px-3 py-3 min-[860px]:px-4", isArchived ? "bg-ink-50" : "bg-white")}>
      <VenueDialog
        venue={venue}
        renderTrigger={(openEdit) => (
          <div className="flex items-center gap-3">
            <Checkbox checked={isSelected} onCheckedChange={onSelectedChange} aria-label={`Select ${venue.name}`} />
            <div className="grid min-w-0 flex-1 gap-0.5">
              <h3 className="flex flex-wrap items-center gap-x-2 gap-y-1 font-semibold break-words">
                {isArchived || venue.isLive ? (
                  venue.name
                ) : (
                  <button type="button" onClick={openEdit} className="cursor-pointer rounded-sm text-start underline-offset-3 hover:underline focus-visible:outline-2 focus-visible:outline-(--color-focus-ring)">
                    {venue.name}
                  </button>
                )}
                {venue.isLive && <Badge variant="success">Live now</Badge>}
              </h3>
              <p className="text-sm text-ink-600">{venueSummary(venue)}</p>
            </div>
            <p className="hidden shrink-0 text-end leading-tight min-[480px]:grid">
              <span className="font-display text-xl font-extrabold tabular-nums text-ink-900">{venue.playedCount}</span>
              <span className="text-xs text-ink-600">played</span>
            </p>
            <DropdownMenu>
              <DropdownMenuTrigger render={<Button ref={triggerRef} variant="ghost" size="icon-sm" aria-label={`Actions for ${venue.name}`} disabled={isWorking} />}>
                <EllipsisIcon aria-hidden />
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-auto max-w-72">
                {isArchived ? (
                  <DropdownMenuItem onClick={run(restoreVenue)}>
                    <RestoreIcon aria-hidden />
                    Restore
                  </DropdownMenuItem>
                ) : (
                  !venue.isLive && (
                    <DropdownMenuItem onClick={openEdit}>
                      <PencilIcon aria-hidden />
                      Edit
                    </DropdownMenuItem>
                  )
                )}
                {canArchive && (
                  <DropdownMenuItem onClick={run(archiveVenue)}>
                    <ArchiveIcon aria-hidden />
                    Archive
                  </DropdownMenuItem>
                )}
                {canDelete && (
                  <DropdownMenuItem variant="destructive" onClick={askDelete}>
                    <Trash2Icon aria-hidden />
                    Delete
                  </DropdownMenuItem>
                )}
                {venue.isLive && <p className="max-w-60 px-2 py-1.5 text-xs text-ink-600">A night here is live, so it can’t be edited or archived until the night ends.</p>}
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        )}
      />
      <FormMessage>{problem}</FormMessage>
      <ConfirmDialog
        open={isConfirmingDelete}
        onOpenChange={setIsConfirmingDelete}
        title={`Delete ${venue.name}?`}
        description="No quiz night has used this venue, so nothing else changes. You can’t undo this."
        confirmLabel="Delete venue"
        onConfirm={() => deleteVenue(venue.id)}
      />
    </li>
  );
}
