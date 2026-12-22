"use client";

import { useRouter } from "next/navigation";
import { useId, useMemo, useState, useTransition } from "react";
import { ArchiveIcon, ChevronDownIcon, MapPinIcon, PlusIcon, Trash2Icon, XIcon } from "@/components/icons";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/inputs/checkbox";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/layout/collapsible";
import { ConfirmDialog } from "@/components/ui/dialogs/confirm-dialog";
import { FormMessage } from "@/features/auth/form/FormMessage";
import { EmptyState } from "@/components/ui/feedback/empty-state";
import { PaginationFor, usePagination } from "@/components/ui/navigation/pagination";
import { filterVenues, NO_VENUE_FILTERS, VenueFilters } from "./VenueFilters";
import { archiveVenues, deleteVenues, restoreVenues } from "./actions";
import { deleteBlocker } from "./VenueDeleteButton";
import type { VenueRow } from "./queries";
import { VenueDialog } from "./VenueDialog";
import { VenueItem } from "./VenueItems";

export { deleteBlocker } from "./VenueDeleteButton";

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

/** Archive (or Restore, for archived ones) and Delete (after one confirmation) for the selected venues, then Clear. */
function BulkActions({ venues, isArchived, onClear }: Readonly<{ venues: VenueRow[]; isArchived: boolean; onClear: () => void }>) {
  const router = useRouter();
  const [isConfirming, setIsConfirming] = useState(false);
  const [problem, setProblem] = useState("");
  const [isRestoring, startRestore] = useTransition();
  const archivable = venues.filter((venue) => venue.nightCount > 0 && !venue.isLive);
  const ids = venues.map((venue) => venue.id);
  const inUse = venues.filter((venue) => deleteBlocker(venue)).length;
  const count = venueCount(ids.length);
  const done = (result: { error?: string }) => {
    if (!result.error) {
      onClear();
      router.refresh();
    }
    return result;
  };
  const restore = () =>
    startRestore(async () => {
      const result = await restoreVenues(ids);
      setProblem(result.error ?? "");
      done(result);
    });
  const archive = () =>
    startRestore(async () => {
      const result = await archiveVenues(archivable.map((venue) => venue.id));
      setProblem(result.error ?? "");
      done(result);
    });
  return (
    <>
      <div className="flex items-center gap-2">
        {isArchived && (
          <Button size="sm" variant="outline" disabled={isRestoring} onClick={restore}>
            Restore
          </Button>
        )}
        {!isArchived && archivable.length > 0 && (
          <Button size="sm" variant="outline" disabled={isRestoring} onClick={archive}>
            <ArchiveIcon aria-hidden />
            Archive
          </Button>
        )}
        <Button size="sm" variant="destructive" onClick={() => setIsConfirming(true)}>
          <Trash2Icon aria-hidden />
          Delete
        </Button>
        <Button size="sm" variant="ghost" onClick={onClear}>
          <XIcon aria-hidden />
          Clear
        </Button>
      </div>
      {problem && <FormMessage>{problem}</FormMessage>}
      <ConfirmDialog
        open={isConfirming}
        onOpenChange={setIsConfirming}
        title={`Delete ${count}?`}
        description={
          inUse
            ? `${venueCount(inUse)} ${inUse === 1 ? "is" : "are"} used by quiz nights, so ${inUse === 1 ? "it stays" : "they stay"}. The rest are deleted. You can’t undo this.`
            : "No quiz night has used them, so nothing else changes. You can’t undo this."
        }
        confirmLabel={`Delete ${count}`}
        onConfirm={async () => done(await deleteVenues(ids))}
      />
    </>
  );
}

/** Venues in one bordered list, like the Questions list: a header to select them all and act on them, then a row each. */
function VenueTable({ venues, label, isArchived = false }: Readonly<{ venues: VenueRow[]; label: string; isArchived?: boolean }>) {
  const selectAllId = useId();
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
      <div className="flex min-h-12 flex-wrap items-center justify-between gap-x-4 gap-y-2 border-b border-ink-200 bg-ink-50 px-3 py-2 min-[860px]:px-4">
        <div className="flex items-center gap-2.5">
          <Checkbox
            id={selectAllId}
            aria-label={`Select all ${isArchived ? "archived venues" : "venues"}`}
            checked={areAllSelected}
            indeterminate={!!selected.length && !areAllSelected}
            onCheckedChange={(checked) => setSelectedIds(new Set(checked ? venues.map((venue) => venue.id) : []))}
          />
          <label htmlFor={selectAllId} className="cursor-pointer text-sm font-medium" aria-live="polite">
            {selected.length ? `${selected.length} selected` : `Select all (${venues.length})`}
          </label>
        </div>
        {!!selected.length && <BulkActions venues={selected} isArchived={isArchived} onClear={() => setSelectedIds(new Set())} />}
      </div>
  );
  const pager = usePagination(venues);
  const items = pager.pageItems.map((venue) => (
    <VenueItem key={venue.id} venue={venue} isSelected={selectedIds.has(venue.id)} onSelectedChange={(isSelected) => toggle(venue.id, isSelected)} />
  ));
  const showsHeader = venues.length >= SELECT_ALL_FROM || selected.length > 0;
  return (
    <div className="grid gap-3">
      <div className="overflow-hidden rounded-md border border-ink-200 bg-white">
        {showsHeader && header}
        <ul aria-label={label} className="divide-y divide-ink-100">
          {items}
        </ul>
      </div>
      <PaginationFor pager={pager} label={label.toLowerCase()} />
    </div>
  );
}

/** The organization's saved venues: add, edit, archive and delete (and restore archived ones). Archived ones wait in a collapsed section. */
export function VenueList({ venues }: Readonly<{ venues: VenueRow[] }>) {
  const [filters, setFilters] = useState(NO_VENUE_FILTERS);
  const active = useMemo(() => venues.filter((venue) => !venue.archivedAt), [venues]);
  const archived = useMemo(() => venues.filter((venue) => venue.archivedAt), [venues]);
  // A new array only when the venues or filters change, so the pager keeps its page between renders.
  const shown = useMemo(() => filterVenues(active, filters), [active, filters]);
  return (
    <div className="grid gap-6">
      {active.length ? (
        <div className="grid gap-3">
          {active.length >= SELECT_ALL_FROM && <VenueFilters filters={filters} onChange={setFilters} />}
          {shown.length ? (
            <VenueTable venues={shown} label="Venues" />
          ) : (
            <p className="rounded-md border border-dashed border-ink-200 bg-ink-50 px-4 py-6 text-center text-ink-600">
              No venues match. Try another name, or set Show to All venues.
            </p>
          )}
        </div>
      ) : (
        // With nothing saved yet, the page header leaves Add venue out, so this is the only one.
        archived.length ? (
          <EmptyState title="No active venues" icon={MapPinIcon}>
            Restore one from Archived below, or add a new one.
          </EmptyState>
        ) : (
          <EmptyState title="No venues yet" icon={MapPinIcon} teammates={[{ avatar: 0, colour: 2 }, { avatar: 6, colour: 5 }]} action={<AddVenueButton />} note="Setup step 1 of 4">
            Save the places you host once, so questions don’t repeat there.
          </EmptyState>
        )
      )}
      {archived.length > 0 && (
        <Collapsible className="grid gap-3">
          <CollapsibleTrigger className="group flex w-fit cursor-pointer items-center gap-1.5 rounded-md py-1 font-display text-lg font-extrabold outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-(--color-focus-ring)">
            Archived ({archived.length})
            <ChevronDownIcon aria-hidden className="size-4 transition-transform group-data-panel-open:rotate-180" />
          </CollapsibleTrigger>
          <CollapsibleContent className="grid gap-2">
            <p className="text-sm text-ink-600">Hidden when you plan a night. Their past nights stay. Restore one to use it again.</p>
            <VenueTable venues={archived} label="Archived venues" isArchived />
          </CollapsibleContent>
        </Collapsible>
      )}
    </div>
  );
}
