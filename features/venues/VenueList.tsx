"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { ChevronDownIcon, MapPinIcon, PencilIcon, PlusIcon, Trash2Icon } from "@/components/icons";
import { Button } from "@/components/ui/button";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { FormMessage } from "@/features/auth/FormMessage";
import { EmptyState } from "@/features/shell/PageHeader";
import { formatLongDate } from "@/lib/nights/dates";
import { archiveVenue, deleteVenue, restoreVenue } from "./actions";
import type { VenueRow } from "./queries";
import { VenueDialog } from "./VenueDialog";
import { useViewMode, type ViewMode, ViewToggle } from "@/components/ui/view-toggle";
import { Tooltip } from "@/components/ui/tooltip";

const plural = (count: number, word: string) => `${count} ${word}${count === 1 ? "" : "s"}`;

function playedSummary(venue: VenueRow): string {
  if (!venue.playedCount) return "No nights played here yet";
  return `${plural(venue.playedCount, "night")} played, last on ${formatLongDate(venue.lastPlayedOn)}`;
}

/** "Add venue", shown in the page header like every other page's main action. */
export function AddVenueButton() {
  return (
    <VenueDialog
      renderTrigger={(open) => (
        <Button onClick={open}>
          <PlusIcon aria-hidden />
          Add venue
        </Button>
      )}
    />
  );
}

function VenueDetails({ venue }: Readonly<{ venue: VenueRow }>) {
  return (
    <div className="grid min-w-0 flex-1 gap-1.5">
      <h3 className="font-display text-lg font-extrabold break-words">{venue.name}</h3>
      <p className="text-sm text-ink-600">{playedSummary(venue)}</p>
    </div>
  );
}

/** Why a venue can't be deleted: quiz nights (drafts included) use it, so their history would break. */
export function deleteBlocker(venue: Pick<VenueRow, "nightCount">): string {
  if (venue.nightCount === 0) return "";
  const nights = `${venue.nightCount} quiz night${venue.nightCount === 1 ? " uses" : "s use"}`;
  return `${nights} this venue, so it can’t be deleted. Archive it instead to hide it from the venue picker.`;
}

/** Always shown, so it's never a mystery: disabled with the reason in a tooltip when nights use the venue. */
function DeleteButton({ venue }: Readonly<{ venue: VenueRow }>) {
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

/** List: one row, details left and actions right. Cards: details on top, actions along the bottom edge. */
const ITEM_LAYOUT = {
  list: { item: "flex flex-wrap items-start justify-between gap-4", actions: "flex flex-wrap gap-2" },
  cards: { item: "flex flex-col gap-4", actions: "mt-auto flex flex-wrap gap-2 border-t border-ink-100 pt-3" },
} as const;

function ActiveVenue({ venue, view }: Readonly<{ venue: VenueRow; view: ViewMode }>) {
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

function ArchivedVenue({ venue, view }: Readonly<{ venue: VenueRow; view: ViewMode }>) {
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

/** The organization's saved venues: add, edit, archive and restore. Archived ones wait in a collapsed section. */
export function VenueList({ venues }: Readonly<{ venues: VenueRow[] }>) {
  const [view, setView] = useViewMode("venues");
  const listClass = view === "cards" ? "grid gap-3 min-[700px]:grid-cols-[repeat(auto-fill,minmax(300px,1fr))]" : "grid gap-3";
  const active = venues.filter((venue) => !venue.archivedAt);
  const archived = venues.filter((venue) => venue.archivedAt);
  return (
    <div className="grid gap-6">
      {active.length ? (
        <section aria-labelledby="venues-heading" className="grid gap-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 id="venues-heading" className="font-display text-lg font-extrabold">
              Venues ({active.length})
            </h2>
            <ViewToggle value={view} onChange={setView} label="Show venues as" />
          </div>
          <ul className={listClass}>
            {active.map((venue) => (
              <ActiveVenue key={venue.id} venue={venue} view={view} />
            ))}
          </ul>
        </section>
      ) : (
        <EmptyState title={archived.length ? "No active venues" : "No venues yet"} icon={MapPinIcon}>
          Venues are the places you run quizzes. Save each one once, then pick it when you plan a night. It also keeps questions from repeating where they were already asked.
        </EmptyState>
      )}
      {archived.length > 0 && (
        <Collapsible className="grid gap-3">
          <CollapsibleTrigger className="group flex w-fit cursor-pointer items-center gap-1.5 rounded-md py-1 font-display text-lg font-extrabold outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-(--color-focus-ring)">
            Archived ({archived.length})
            <ChevronDownIcon aria-hidden className="size-4 transition-transform group-data-panel-open:rotate-180" />
          </CollapsibleTrigger>
          <CollapsibleContent>
            <ul className={listClass}>
              {archived.map((venue) => (
                <ArchivedVenue key={venue.id} venue={venue} view={view} />
              ))}
            </ul>
          </CollapsibleContent>
        </Collapsible>
      )}
    </div>
  );
}
