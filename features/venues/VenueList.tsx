"use client";

import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { MapPinIcon, PlusIcon, Trash2Icon, XIcon } from "@/components/icons";
import { Button } from "@/components/ui/button";
import { ListPanel, ListPanelHeader, SelectAll } from "@/components/ui/layout/list-panel";
import { ConfirmDialog } from "@/components/ui/dialogs/confirm-dialog";
import { EmptyState } from "@/components/ui/feedback/empty-state";
import { PaginationFor, usePagination } from "@/components/ui/navigation/pagination";
import { filterVenues, NO_VENUE_FILTERS, VenueFilters } from "./VenueFilters";
import { deleteVenues } from "./actions";
import type { VenueRow } from "./queries";
import { VenueDialog } from "./VenueDialog";
import { VenueItem } from "./VenueItems";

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

/** The page header's actions: Add venue. Venues are short rows, so there's no List / Cards switch. */
export function VenueHeaderActions() {
  return <AddVenueButton />;
}

/** From this many venues, the list shows search, filters and Select all; below it, ticking a row brings the bar up. */
const SELECT_ALL_FROM = 6;

const venueCount = (count: number) => `${count} venue${count === 1 ? "" : "s"}`;

/** Delete (after one confirmation) for the selected venues, then Clear. */
function BulkActions({ venues, onClear }: Readonly<{ venues: VenueRow[]; onClear: () => void }>) {
  const router = useRouter();
  const [isConfirming, setIsConfirming] = useState(false);
  const ids = venues.map((venue) => venue.id);
  const kept = venues.filter((venue) => venue.isLive || venue.playedCount > 0).length;
  const count = venueCount(ids.length);
  return (
    <>
      <div className="flex items-center gap-2">
        <Button size="sm" variant="destructive" onClick={() => setIsConfirming(true)}>
          <Trash2Icon aria-hidden />
          Delete
        </Button>
        <Button size="sm" variant="ghost" onClick={onClear}>
          <XIcon aria-hidden />
          Clear
        </Button>
      </div>
      <ConfirmDialog
        open={isConfirming}
        onOpenChange={setIsConfirming}
        title={`Delete ${count}?`}
        description={`Nights planned here keep the venue name. ${kept ? `${venueCount(kept)} with live or played nights ${kept === 1 ? "stays" : "stay"}. ` : ""}You can’t undo this.`}
        confirmLabel={`Delete ${count}`}
        onConfirm={async () => {
          const result = await deleteVenues(ids);
          if (!result.error) {
            onClear();
            router.refresh();
          }
          return result;
        }}
      />
    </>
  );
}

/** Venues in one bordered list, like the Questions list: a header to select them all and act on them, then a row each. */
function VenueTable({ venues, label }: Readonly<{ venues: VenueRow[]; label: string }>) {
  const [selectedIds, setSelectedIds] = useState<ReadonlySet<string>>(new Set());
  // Only venues still listed count, so a refresh never leaves hidden selections.
  const selected = venues.filter((venue) => selectedIds.has(venue.id));
  const areAllSelected = selected.length === venues.length;
  const toggle = (venueId: string, isSelected: boolean) =>
    setSelectedIds((current) => {
      const next = new Set(current);
      if (isSelected) next.add(venueId);
      else next.delete(venueId);
      return next;
    });
  const header = (
      <ListPanelHeader>
        <SelectAll
          ariaLabel={"Select all venues"}
          text={selected.length ? `${selected.length} selected` : `Select all (${venues.length})`}
          checked={areAllSelected}
          indeterminate={!!selected.length && !areAllSelected}
          onCheckedChange={(checked) => setSelectedIds(new Set(checked ? venues.map((venue) => venue.id) : []))}
        />
        {!!selected.length && <BulkActions venues={selected} onClear={() => setSelectedIds(new Set())} />}
      </ListPanelHeader>
  );
  const pager = usePagination(venues);
  const items = pager.pageItems.map((venue) => (
    <VenueItem key={venue.id} venue={venue} isSelected={selectedIds.has(venue.id)} onSelectedChange={(isSelected) => toggle(venue.id, isSelected)} />
  ));
  const showsHeader = venues.length >= SELECT_ALL_FROM || selected.length > 0;
  return (
    <div className="grid gap-3">
      <ListPanel label={label} header={showsHeader && header}>
        {items}
      </ListPanel>
      <PaginationFor pager={pager} label={label.toLowerCase()} />
    </div>
  );
}

/** The organization's saved venues: add, edit and delete. */
export function VenueList({ venues }: Readonly<{ venues: VenueRow[] }>) {
  const [filters, setFilters] = useState(NO_VENUE_FILTERS);
  // A new array only when the venues or filters change, so the pager keeps its page between renders.
  const shown = useMemo(() => filterVenues(venues, filters), [venues, filters]);
  if (!venues.length) {
    // With nothing saved yet, the page header leaves Add venue out, so this is the only one.
    return (
      <EmptyState title="No venues yet" icon={MapPinIcon} teammates={[{ avatar: 0, colour: 2 }, { avatar: 6, colour: 5 }]} action={<AddVenueButton />} note="Setup step 1 of 4">
        Save the places you host once, so questions don’t repeat there.
      </EmptyState>
    );
  }
  return (
    <div className="grid gap-3">
      {venues.length >= SELECT_ALL_FROM && <VenueFilters filters={filters} onChange={setFilters} />}
      {shown.length ? (
        <VenueTable venues={shown} label="Venues" />
      ) : (
        <p className="rounded-md border border-dashed border-ink-200 bg-ink-50 px-4 py-6 text-center text-ink-600">
          No venues match. Try another name, or open Filters and set Show to All venues.
        </p>
      )}
    </div>
  );
}
