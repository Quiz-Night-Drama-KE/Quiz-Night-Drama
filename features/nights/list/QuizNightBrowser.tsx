"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/navigation/tabs";
import type { VenueOption } from "@/lib/venues/options";
import { DuplicateNightProvider } from "../create/DuplicateNight";
import { NightExportBar } from "../export/NightExportBar";
import { matchesNightFilters, NightFilters, NO_NIGHT_FILTERS, type NightFilterState } from "./NightFilters";
import { NightGrid } from "./NightGrid";
import { isExportable, isSelectable, type NightSelection } from "./nightCardParts";
import type { Night } from "../queries";

type NightTab = "upcoming" | "past";

/** Coming up: drafts and the live night. Past: played or imported. */
const isUpcoming = (night: Night) => night.status !== "played";

/** The live night first, then the soonest. */
const soonestFirst = (a: Night, b: Night) => Number(b.status === "live") - Number(a.status === "live") || a.night_date.localeCompare(b.night_date);

/**
 * Every quiz night, in two tabs: Coming up (the live one, then soonest first) and Past (newest first),
 * narrowed by a title or venue search and the Filters button.
 */
export function QuizNightBrowser({ nights, liveGameTitle, venues = [] }: Readonly<{ nights: Night[]; liveGameTitle: string | null; venues?: VenueOption[] }>) {
  const [filters, setFilters] = useState<NightFilterState>(NO_NIGHT_FILTERS);
  const [tab, setTab] = useState<NightTab>("upcoming");
  // Nights ticked to export or delete, kept across filters and pages.
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const matching = nights.filter((night) => matchesNightFilters(night, filters));
  const upcoming = matching.filter(isUpcoming).sort(soonestFirst);
  const past = matching.filter((night) => !isUpcoming(night)).sort((a, b) => b.night_date.localeCompare(a.night_date));
  const shown = tab === "upcoming" ? upcoming : past;
  const isFiltered = !!filters.query.trim() || !!filters.venue || !!(filters.dates.from || filters.dates.to);
  const emptyMessage = isFiltered ? "No nights match. Try other words or fewer filters." : tab === "upcoming" ? "Nothing coming up. Plan the next night with New quiz night." : "No past nights yet.";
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
    <DuplicateNightProvider venues={venues}>
    <div className="grid gap-3">
      <Tabs value={tab} onValueChange={(next) => setTab(next as NightTab)}>
        <TabsList aria-label="Which nights">
          <TabsTrigger value="upcoming">Coming up ({upcoming.length})</TabsTrigger>
          <TabsTrigger value="past">Past ({past.length})</TabsTrigger>
        </TabsList>
      </Tabs>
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
        <p className="grid justify-items-center gap-2 rounded-md bg-ink-50 px-4 py-8 text-center text-ink-600">
          {emptyMessage}
          {isFiltered && (
            <Button variant="outline" size="sm" onClick={() => setFilters(NO_NIGHT_FILTERS)}>
              Clear filters
            </Button>
          )}
        </p>
      )}
    </div>
    </DuplicateNightProvider>
  );
}
