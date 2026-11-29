"use client";

import { useState } from "react";
import { ChevronDownIcon, MapPinIcon, PlusIcon } from "@/components/icons";
import { Button } from "@/components/ui/button";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { EmptyState } from "@/features/shell/PageHeader";
import type { VenueRow } from "./queries";
import { ActiveVenue, ArchivedVenue } from "./VenueItems";

export { deleteBlocker } from "./VenueDeleteButton";
import { VenueDialog } from "./VenueDialog";
import { useViewMode, ViewToggle } from "@/components/ui/view-toggle";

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
