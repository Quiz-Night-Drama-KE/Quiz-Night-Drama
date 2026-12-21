"use client";

import { useState } from "react";
import { NightExportBar } from "../export/NightExportBar";
import { matchesNightFilters, NightFilters, NO_NIGHT_FILTERS, type NightFilterState } from "./NightFilters";
import { NightGrid } from "./NightGrid";
import { isExportable, isSelectable, type NightSelection } from "./nightCardParts";
import type { Night } from "../queries";

/**
 * Every quiz night in one list: the live one first, then newest first. Drafts and past nights run
 * in the app, narrowed by a title search and the Filters button.
 */
export function QuizNightBrowser({ nights, liveGameTitle }: Readonly<{ nights: Night[]; liveGameTitle: string | null }>) {
  const [filters, setFilters] = useState<NightFilterState>(NO_NIGHT_FILTERS);
  // Nights ticked to export or delete, kept across filters and pages.
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const shown = nights
    .filter((night) => matchesNightFilters(night, filters))
    // The live night first, then newest first.
    .sort((a, b) => Number(b.status === "live") - Number(a.status === "live") || b.night_date.localeCompare(a.night_date));
  const isFiltered = shown.length !== nights.length;
  const emptyMessage = filters.query.trim()
    ? "No nights match that title. Try other words."
    : isFiltered
      ? "No nights match these filters. Try fewer filters."
      : "No nights yet. Start a new quiz night from Create.";
  // Every night that matches, on every page: "Select all" means all of them. Only past ones export.
  const selectableIds = shown.filter(isSelectable).map((night) => night.id);
  const pastIds = new Set(nights.filter(isExportable).map((night) => night.id));
  const exportableIds = selectedIds.filter((nightId) => pastIds.has(nightId));
  const selection: NightSelection = {
    isSelected: (nightId) => selectedIds.includes(nightId),
    toggle: (nightId, selected) => setSelectedIds((ids) => (selected ? [...ids.filter((other) => other !== nightId), nightId] : ids.filter((other) => other !== nightId))),
  };
  const selectAll = (selected: boolean) =>
    setSelectedIds((ids) => (selected ? [...new Set([...ids, ...selectableIds])] : ids.filter((nightId) => !selectableIds.includes(nightId))));
  return (
    <div className="grid gap-3">
      <NightFilters nights={nights} filters={filters} onChange={setFilters} shownCount={shown.length} />
      {shown.length ? (
        <NightGrid
          nights={shown}
          liveGameTitle={liveGameTitle}
          viewKey="plan"
          selection={selection}
          header={<NightExportBar selectableIds={selectableIds} selectedIds={selectedIds} exportableIds={exportableIds} onSelectAll={selectAll} onClear={() => setSelectedIds([])} />}
        />
      ) : (
        <p className="grid justify-items-center gap-2 rounded-md bg-ink-50 px-4 py-8 text-center text-ink-600">{emptyMessage}</p>
      )}
    </div>
  );
}
