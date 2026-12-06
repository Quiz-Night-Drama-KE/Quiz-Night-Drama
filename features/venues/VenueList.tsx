"use client";

import { useRouter } from "next/navigation";
import { useId, useState, useTransition } from "react";
import { ChevronDownIcon, MapPinIcon, PlusIcon, Trash2Icon, XIcon } from "@/components/icons";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { FormMessage } from "@/features/auth/FormMessage";
import { EmptyState } from "@/features/shell/PageHeader";
import { deleteVenues, restoreVenues } from "./actions";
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

const venueCount = (count: number) => `${count} venue${count === 1 ? "" : "s"}`;

/** Delete (after one confirmation) for the selected venues, or Restore for archived ones, then Clear. */
function BulkActions({ venues, isArchived, onClear }: Readonly<{ venues: VenueRow[]; isArchived: boolean; onClear: () => void }>) {
  const router = useRouter();
  const [isConfirming, setIsConfirming] = useState(false);
  const [problem, setProblem] = useState("");
  const [isRestoring, startRestore] = useTransition();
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
  return (
    <>
      <div className="flex items-center gap-2">
        {isArchived && (
          <Button size="sm" variant="outline" disabled={isRestoring} onClick={restore}>
            Restore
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
  return (
    <div className="overflow-hidden rounded-md border border-ink-200 bg-white">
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
      <ul aria-label={label} className="divide-y divide-ink-100">
        {venues.map((venue) => (
          <VenueItem key={venue.id} venue={venue} isSelected={selectedIds.has(venue.id)} onSelectedChange={(isSelected) => toggle(venue.id, isSelected)} />
        ))}
      </ul>
    </div>
  );
}

/** The organization's saved venues: add, edit and delete (and restore ones archived earlier). Archived ones wait in a collapsed section. */
export function VenueList({ venues }: Readonly<{ venues: VenueRow[] }>) {
  const active = venues.filter((venue) => !venue.archivedAt);
  const archived = venues.filter((venue) => venue.archivedAt);
  return (
    <div className="grid gap-6">
      {active.length ? (
        <VenueTable venues={active} label="Venues" />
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
            <VenueTable venues={archived} label="Archived venues" isArchived />
          </CollapsibleContent>
        </Collapsible>
      )}
    </div>
  );
}
