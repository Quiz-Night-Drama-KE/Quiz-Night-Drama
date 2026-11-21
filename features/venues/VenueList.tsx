"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { ChevronDownIcon, MapPinIcon, PencilIcon, PlusIcon, Trash2Icon } from "@/components/icons";
import { Chip } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { FormMessage } from "@/features/auth/FormMessage";
import { EmptyState } from "@/features/shell/PageHeader";
import { formatLongDate } from "@/lib/nights/dates";
import { archiveVenue, deleteVenue, restoreVenue } from "./actions";
import type { VenueRow } from "./queries";
import { VenueDialog } from "./VenueDialog";

const plural = (count: number, word: string) => `${count} ${word}${count === 1 ? "" : "s"}`;

function playedSummary(venue: VenueRow): string {
  if (!venue.playedCount) return "No nights played here yet";
  return `${plural(venue.playedCount, "night")} played · last on ${formatLongDate(venue.lastPlayedOn)}`;
}

function AddVenueButton() {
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
      <div className="flex flex-wrap items-baseline gap-x-2">
        <h3 className="font-display text-lg font-extrabold break-words">{venue.name}</h3>
        {venue.area && <span className="text-ink-600">{venue.area}</span>}
      </div>
      <p className="text-sm text-ink-600">{playedSummary(venue)}</p>
      {(venue.defaultMaxTeams || venue.defaultPlayersPerTeam) && (
        <p className="flex flex-wrap gap-1.5">
          {venue.defaultMaxTeams && <Chip>Up to {plural(venue.defaultMaxTeams, "team")}</Chip>}
          {venue.defaultPlayersPerTeam && <Chip>{plural(venue.defaultPlayersPerTeam, "player")} per team</Chip>}
        </p>
      )}
      {venue.notes && <p className="text-sm whitespace-pre-line">{venue.notes}</p>}
    </div>
  );
}

function DeleteButton({ venue }: Readonly<{ venue: VenueRow }>) {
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

function ActiveVenue({ venue }: Readonly<{ venue: VenueRow }>) {
  return (
    <li className="flex flex-wrap items-start justify-between gap-4 rounded-lg border border-ink-200 bg-white p-4">
      <VenueDetails venue={venue} />
      <div className="flex flex-wrap gap-2">
        <VenueDialog
          venue={venue}
          renderTrigger={(open) => (
            <Button variant="outline" size="sm" onClick={open} aria-label={`Edit ${venue.name}`}>
              <PencilIcon aria-hidden />
              Edit
            </Button>
          )}
        />
        {venue.nightCount === 0 && <DeleteButton venue={venue} />}
        <ConfirmDialog
          trigger={
            <Button variant="outline" size="sm" aria-label={`Archive ${venue.name}`}>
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

function ArchivedVenue({ venue }: Readonly<{ venue: VenueRow }>) {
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
    <li className="grid gap-2 rounded-lg border border-ink-200 bg-ink-50 p-4">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <VenueDetails venue={venue} />
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" size="sm" disabled={isPending} onClick={restore} aria-label={`Restore ${venue.name}`}>
            {isPending ? "Restoring…" : "Restore"}
          </Button>
          {venue.nightCount === 0 && <DeleteButton venue={venue} />}
        </div>
      </div>
      <FormMessage>{error}</FormMessage>
    </li>
  );
}

/** The organization's saved venues: add, edit, archive and restore. Archived ones wait in a collapsed section. */
export function VenueList({ venues }: Readonly<{ venues: VenueRow[] }>) {
  const active = venues.filter((venue) => !venue.archivedAt);
  const archived = venues.filter((venue) => venue.archivedAt);
  return (
    <div className="grid max-w-260 gap-6">
      <div className="flex justify-end max-[859px]:justify-start">
        <AddVenueButton />
      </div>
      {active.length ? (
        <section aria-labelledby="venues-heading" className="grid gap-3">
          <h2 id="venues-heading" className="font-display text-lg font-extrabold">
            Venues ({active.length})
          </h2>
          <ul className="grid gap-3">
            {active.map((venue) => (
              <ActiveVenue key={venue.id} venue={venue} />
            ))}
          </ul>
        </section>
      ) : (
        <EmptyState title={archived.length ? "No active venues" : "No venues yet"} icon={MapPinIcon}>
          Venues are the places you run quizzes. Save each one once, then pick it when you plan a night. It also keeps questions from repeating where they were already asked, and can pre-fill that venue’s usual team limits when you go live.
        </EmptyState>
      )}
      {archived.length > 0 && (
        <Collapsible className="grid gap-3">
          <CollapsibleTrigger className="group flex w-fit cursor-pointer items-center gap-1.5 rounded-md py-1 font-display text-lg font-extrabold outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-(--color-focus-ring)">
            Archived ({archived.length})
            <ChevronDownIcon aria-hidden className="size-4 transition-transform group-data-panel-open:rotate-180" />
          </CollapsibleTrigger>
          <CollapsibleContent>
            <ul className="grid gap-3">
              {archived.map((venue) => (
                <ArchivedVenue key={venue.id} venue={venue} />
              ))}
            </ul>
          </CollapsibleContent>
        </Collapsible>
      )}
    </div>
  );
}
