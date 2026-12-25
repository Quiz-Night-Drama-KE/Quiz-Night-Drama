"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { LoaderCircleIcon, ShuffleIcon } from "@/components/icons";
import { Button } from "@/components/ui/button";
import { DialogClose, DialogFooter } from "@/components/ui/dialogs/dialog";
import { useUnsavedChanges } from "@/components/ui/unsaved-changes";
import { FormMessage } from "@/features/auth/form/FormMessage";
import type { BankFilters as Filters } from "@/lib/bank/filters";
import { pickQuestions } from "@/lib/bank/pick";
import { addFromBank } from "./addFromBankAction";
import { FilterChips } from "@/components/ui/popovers/filters-popover";
import { Tooltip } from "@/components/ui/popovers/tooltip";
import { BankFilters, bankFilterChips, withoutChip } from "./BankFilters";
import { BankResults } from "./BankResults";
import { useBankSearch } from "./useBankSearch";
import { plural } from "@/lib/format/plural";

function resultsLabel(count: number): string {
  return `${plural(count, "past question")} not yet asked at this venue`;
}

function addLabel(count: number, isAdding: boolean): string {
  if (isAdding) return "Adding…";
  if (!count) return "Add questions";
  return `Add ${plural(count, "question")}`;
}

export type BankPickerProps = {
  nightId: string;
  roundId: string;
  /** The round's name; kept for the caller, but it no longer limits what can be picked. */
  topic: string;
  room: number;
};

/** The picker's contents; mounted fresh each time the dialog opens. */
export function BankPicker({
  nightId,
  roundId,
  room,
  onDone,
}: Readonly<BankPickerProps & { onDone: () => void }>) {
  // Every past question, whatever its topic: topics aren't reliable enough to decide what a round can use.
  // Search and the filters narrow it down.
  const [filters, setFilters] = useState<Filters>({});
  // Set after a shuffle that couldn't fill the round, so the host knows why it picked fewer.
  const [shortBy, setShortBy] = useState(0);
  const changeFilters = (next: Filters) => {
    setFilters(next);
    setShortBy(0);
  };
  const { overview, results, error, isSearching } =
    useBankSearch(nightId, filters);
  const [selected, setSelected] = useState<string[]>([]);
  useUnsavedChanges(selected.length > 0);
  const [addError, setAddError] = useState("");
  const [isAdding, startAdding] = useTransition();
  const router = useRouter();
  const items = results?.items ?? [];
  const chips = bankFilterChips(filters);
  // Questions stay grouped by night (newest first); within that order, chosen ones come first so a shuffle is easy to review.
  const ordered = [...items].sort(
    (a, b) =>
      (b.fromDate ?? "").localeCompare(a.fromDate ?? "") ||
      Number(selected.includes(b.id)) - Number(selected.includes(a.id)),
  );

  const shuffle = () => {
    const picked = pickQuestions(items, room, { avoidTexts: results?.nightTexts ?? [] });
    setSelected(picked.map((item) => item.id));
    setShortBy(room - picked.length);
  };
  const toggle = (id: string) =>
    setSelected((current) =>
      current.includes(id)
        ? current.filter((entry) => entry !== id)
        : [...current, id],
    );
  const add = () =>
    startAdding(async () => {
      const result = await addFromBank(nightId, roundId, selected);
      if (result.error) return setAddError(result.error);
      router.refresh();
      onDone();
    });

  return (
    <>
      <BankFilters
        filters={filters}
        overview={overview}
        onChange={changeFilters}
      />
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <p role="status" className="text-sm text-ink-600">
            {isSearching ? "Searching…" : resultsLabel(items.length)}
          </p>
          <FilterChips
            chips={chips}
            onRemove={(key) => changeFilters(withoutChip(filters, key))}
            onClearAll={chips.length || filters.keyword ? () => changeFilters({}) : undefined}
          />
        </div>
        <Tooltip content="Picks at random, favouring questions not asked for a while and mixing past nights.">
          <Button size="sm" variant="outline" disabled={!items.length} onClick={shuffle}>
            <ShuffleIcon aria-hidden />
            Shuffle {room}
          </Button>
        </Tooltip>
      </div>
      <FormMessage>{error}</FormMessage>
      {shortBy > 0 && (
        <p role="status" className="text-sm text-warning">
          Only {room - shortBy} question{room - shortBy === 1 ? "" : "s"} could be picked
          {items.length < room ? ": that’s all that match. Clear a filter, or add the others another way." : ": the others are too alike to ask in one night. Add the rest another way."}
        </p>
      )}
      {isSearching && !results ? (
        <LoaderCircleIcon
          aria-hidden
          className="mx-auto size-6 animate-spin text-ink-400"
        />
      ) : items.length ? (
        <BankResults
          items={ordered}
          selected={selected}
          room={room}
          onToggle={toggle}
        />
      ) : (
        <p className="rounded-md bg-ink-50 px-4 py-6 text-center text-ink-600">
          No past questions match. Clear a filter or search other words.
        </p>
      )}
      <FormMessage>{addError}</FormMessage>
      <DialogFooter className="items-center">
        <p aria-live="polite" className="me-auto text-sm font-bold text-ink-600 tabular-nums">
          {selected.length} of {room} chosen
        </p>
        <DialogClose render={<Button variant="outline" type="button" />}>
          Cancel
        </DialogClose>
        <Button disabled={!selected.length || isAdding} onClick={add}>
          {addLabel(selected.length, isAdding)}
        </Button>
      </DialogFooter>
    </>
  );
}
