"use client";

import { useRouter } from "next/navigation";
import { useRef, useState, useTransition } from "react";
import { ArchiveIcon, EllipsisIcon, PencilIcon, RestoreIcon, Trash2Icon } from "@/components/icons";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { FormMessage } from "@/features/auth/FormMessage";
import { formatLongDate } from "@/lib/nights/dates";
import { archiveVenue, deleteVenue, restoreVenue } from "./actions";
import type { VenueRow } from "./queries";
import { deleteBlocker } from "./VenueDeleteButton";
import { VenueDialog } from "./VenueDialog";

const plural = (count: number, word: string) => `${count} ${word}${count === 1 ? "" : "s"}`;

function playedSummary(venue: VenueRow): string {
  if (!venue.playedCount) return "No nights played here yet";
  return `${plural(venue.playedCount, "night")} played, last on ${formatLongDate(venue.lastPlayedOn)}`;
}

type Props = { venue: VenueRow; isSelected: boolean; onSelectedChange: (isSelected: boolean) => void };

/**
 * One venue as a row, like a question on the Questions page: a checkbox, its name and how often it's been
 * played, then Edit, Archive or Restore, and Delete in its menu.
 */
export function VenueItem({ venue, isSelected, onSelectedChange }: Readonly<Props>) {
  const router = useRouter();
  const triggerRef = useRef<HTMLButtonElement>(null);
  const [confirming, setConfirming] = useState<"archive" | "delete" | null>(null);
  const [problem, setProblem] = useState("");
  const [isWorking, startWork] = useTransition();
  const isArchived = !!venue.archivedAt;
  const blocker = deleteBlocker(venue);

  /** Focus returns to the menu button first, so closing a dialog doesn't land on an item that has gone. */
  const ask = (which: "archive" | "delete") => () => {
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
    <li className={`grid gap-2 px-3 py-3 min-[860px]:px-4 ${isArchived ? "bg-ink-50" : ""}`}>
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
                    <DropdownMenuItem variant="destructive" onClick={ask("archive")}>
                      <ArchiveIcon aria-hidden />
                      Archive
                    </DropdownMenuItem>
                  </>
                )}
                <DropdownMenuSeparator />
                {/* Always offered, so it's never a mystery: disabled with the reason under it when nights use the venue. */}
                <DropdownMenuItem variant="destructive" disabled={!!blocker} onClick={ask("delete")}>
                  <Trash2Icon aria-hidden />
                  Delete
                </DropdownMenuItem>
                {blocker && <p className="px-2 pb-1.5 text-xs text-ink-600">{blocker}</p>}
              </DropdownMenuContent>
            </DropdownMenu>
          )}
        />
      </div>
      <FormMessage>{problem}</FormMessage>
      <ConfirmDialog
        open={confirming === "archive"}
        onOpenChange={(open) => !open && setConfirming(null)}
        title={`Archive ${venue.name}?`}
        description="It disappears from the venue picker, but its quiz nights and question history stay. You can restore it any time."
        confirmLabel="Archive venue"
        onConfirm={() => archiveVenue(venue.id)}
      />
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
