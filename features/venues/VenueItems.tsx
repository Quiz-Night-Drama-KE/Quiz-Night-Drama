"use client";

import { useRouter } from "next/navigation";
import { useRef, useState, useTransition } from "react";
import { EllipsisIcon, PencilIcon, RestoreIcon, Trash2Icon } from "@/components/icons";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/inputs/checkbox";
import { ConfirmDialog } from "@/components/ui/dialogs/confirm-dialog";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/popovers/dropdown-menu";
import { Tooltip } from "@/components/ui/popovers/tooltip";
import { FormMessage } from "@/features/auth/form/FormMessage";
import type { ViewMode } from "@/components/ui/navigation/view-toggle";
import { cn } from "@/lib/utils";
import { formatLongDate } from "@/lib/nights/dates";
import { deleteVenue, restoreVenue } from "./actions";
import type { VenueRow } from "./queries";
import { deleteBlocker } from "./VenueDeleteButton";
import { VenueDialog } from "./VenueDialog";

const plural = (count: number, word: string) => `${count} ${word}${count === 1 ? "" : "s"}`;

function playedSummary(venue: VenueRow): string {
  if (!venue.playedCount) return "No nights played here yet";
  return `${plural(venue.playedCount, "night")} played, last on ${formatLongDate(venue.lastPlayedOn)}`;
}

type Props = { venue: VenueRow; isSelected: boolean; onSelectedChange: (isSelected: boolean) => void; view?: ViewMode };

/**
 * One venue as a row, like a question on the Questions page: a checkbox, its name and how often it's been
 * played, then Edit (or Restore, for a venue archived earlier) and Delete in its menu.
 */
export function VenueItem({ venue, isSelected, onSelectedChange, view = "list" }: Readonly<Props>) {
  const router = useRouter();
  const triggerRef = useRef<HTMLButtonElement>(null);
  const [confirming, setConfirming] = useState<"delete" | null>(null);
  const [problem, setProblem] = useState("");
  const [isWorking, startWork] = useTransition();
  const isArchived = !!venue.archivedAt;
  const blocker = deleteBlocker(venue);

  /** Focus returns to the menu button first, so closing a dialog doesn't land on an item that has gone. */
  const ask = (which: "delete") => () => {
    triggerRef.current?.focus();
    setConfirming(which);
  };
  const restore = () =>
    startWork(async () => {
      const result = await restoreVenue(venue.id);
      setProblem(result.error ?? "");
      if (!result.error) router.refresh();
    });

  return (
    <li className={cn("grid content-start gap-2", view === "cards" ? "rounded-lg border border-ink-200 p-4" : "px-3 py-3 min-[860px]:px-4", isArchived ? "bg-ink-50" : "bg-white")}>
      <div className="flex items-start gap-2">
        <Checkbox checked={isSelected} onCheckedChange={onSelectedChange} aria-label={`Select ${venue.name}`} className="mt-0.5" />
        <div className="grid min-w-0 flex-1 gap-1">
          <h3 className="font-semibold break-words">{venue.name}</h3>
          <p className="text-sm text-ink-600">{playedSummary(venue)}</p>
        </div>
        <VenueDialog
          venue={venue}
          renderTrigger={(openEdit) => (
            <DropdownMenu>
              <DropdownMenuTrigger render={<Button ref={triggerRef} variant="ghost" size="icon-sm" aria-label={`Actions for ${venue.name}`} disabled={isWorking} />}>
                <EllipsisIcon aria-hidden />
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-auto max-w-72">
                {isArchived ? (
                  <DropdownMenuItem onClick={restore}>
                    <RestoreIcon aria-hidden />
                    Restore
                  </DropdownMenuItem>
                ) : (
                  <>
                    <DropdownMenuItem onClick={openEdit}>
                      <PencilIcon aria-hidden />
                      Edit
                    </DropdownMenuItem>
                  </>
                )}
                {isArchived && <DropdownMenuSeparator />}
                {/* Always offered, so it's never a mystery: disabled with the reason in a tooltip when nights use the venue. */}
                {blocker ? (
                  <Tooltip content={blocker} className="flex w-full">
                    <DropdownMenuItem variant="destructive" disabled className="w-full" aria-description={blocker}>
                      <Trash2Icon aria-hidden />
                      Delete
                    </DropdownMenuItem>
                  </Tooltip>
                ) : (
                  <DropdownMenuItem variant="destructive" onClick={ask("delete")}>
                    <Trash2Icon aria-hidden />
                    Delete
                  </DropdownMenuItem>
                )}
              </DropdownMenuContent>
            </DropdownMenu>
          )}
        />
      </div>
      <FormMessage>{problem}</FormMessage>
      <ConfirmDialog
        open={confirming === "delete"}
        onOpenChange={(open) => !open && setConfirming(null)}
        title={`Delete ${venue.name}?`}
        description="No quiz night has used this venue, so nothing else changes. You can’t undo this."
        confirmLabel="Delete venue"
        onConfirm={() => deleteVenue(venue.id)}
      />
    </li>
  );
}
