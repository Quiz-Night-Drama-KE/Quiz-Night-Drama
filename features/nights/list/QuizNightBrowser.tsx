"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { Pagination } from "@/components/ui/navigation/pagination";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/navigation/tabs";
import type { VenueOption } from "@/lib/venues/options";
import { DuplicateNightProvider } from "../create/DuplicateNight";
import { NightExportBar } from "../export/NightExportBar";
import { matchesNightFilters, NightFilters, NO_NIGHT_FILTERS, type NightFilterState } from "./NightFilters";
import { NightGrid } from "./NightGrid";
import { isSelectable, type NightSelection } from "./nightCardParts";
import { nightsHref, PAST_PAGE_SIZE } from "./nightsParams";
import type { Night, PastNightsPage } from "../queries";

type NightTab = "upcoming" | "past";

const soonestFirst = (a: Night, b: Night) => Number(b.status === "live") - Number(a.status === "live") || a.night_date.localeCompare(b.night_date);

const EMPTY_PAST: PastNightsPage = { items: [], total: 0, page: 1, pageCount: 1 };

type Props = {
  nights: Night[];
  past?: PastNightsPage;
  initialFilters?: NightFilterState;
  startOnPast?: boolean;
  liveGameTitle: string | null;
  venues?: VenueOption[];
  years?: string[];
};

export function QuizNightBrowser({ nights, past = EMPTY_PAST, initialFilters = NO_NIGHT_FILTERS, startOnPast = false, liveGameTitle, venues = [], years = [] }: Readonly<Props>) {
  const router = useRouter();
  const [, startTransition] = useTransition();
  const [filters, setFilters] = useState<NightFilterState>(initialFilters);
  const [tab, setTab] = useState<NightTab>(startOnPast ? "past" : "upcoming");
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const loadedHref = nightsHref(initialFilters);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => {
    const href = nightsHref(filters);
    if (href === loadedHref) return;
    timer.current = setTimeout(() => startTransition(() => router.replace(href)), 300);
    return () => clearTimeout(timer.current);
  }, [filters, loadedHref, router]);
  const upcoming = nights.filter((night) => matchesNightFilters(night, filters)).sort(soonestFirst);
  const shown = tab === "upcoming" ? upcoming : past.items;
  const shownCount = tab === "upcoming" ? upcoming.length : past.total;
  const isFiltered = !!filters.query.trim() || !!filters.venue || !!(filters.dates.from || filters.dates.to);
  const emptyMessage = isFiltered ? "No nights match. Try other words or fewer filters." : tab === "upcoming" ? "Nothing coming up. Plan the next night with New quiz night." : "No past nights yet.";
  const selectableIds = shown.filter(isSelectable).map((night) => night.id);
  const draftIds = new Set(nights.map((night) => night.id));
  const exportableIds = selectedIds.filter((nightId) => !draftIds.has(nightId));
  const selection: NightSelection = {
    isSelected: (nightId) => selectedIds.includes(nightId),
    toggle: (nightId, selected) => setSelectedIds((ids) => (selected ? [...ids.filter((other) => other !== nightId), nightId] : ids.filter((other) => other !== nightId))),
  };
  const selectAll = (selected: boolean) =>
    setSelectedIds((ids) => (selected ? [...new Set([...ids, ...selectableIds])] : ids.filter((nightId) => !selectableIds.includes(nightId))));
  const pageHref = (page: number) => nightsHref(initialFilters, page);
  return (
    <DuplicateNightProvider venues={venues}>
    <div className="grid gap-3">
      <Tabs value={tab} onValueChange={(next) => setTab(next as NightTab)}>
        <TabsList aria-label="Which nights">
          <TabsTrigger value="upcoming">Coming up ({upcoming.length})</TabsTrigger>
          <TabsTrigger value="past">Past ({past.total})</TabsTrigger>
        </TabsList>
      </Tabs>
      <NightFilters venueNames={venues.map((venue) => venue.name)} years={years} filters={filters} onChange={setFilters} shownCount={shownCount} />
      {shown.length ? (
        <NightGrid
          nights={shown}
          liveGameTitle={liveGameTitle}
          viewKey="plan"
          isPagedOnServer={tab === "past"}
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
      {tab === "past" && shown.length > 0 && (
        <Pagination
          label="past quiz nights"
          page={past.page}
          pageCount={past.pageCount}
          first={(past.page - 1) * PAST_PAGE_SIZE + 1}
          last={Math.min(past.page * PAST_PAGE_SIZE, past.total)}
          total={past.total}
          hrefs={{ previous: past.page > 1 ? pageHref(past.page - 1) : null, next: past.page < past.pageCount ? pageHref(past.page + 1) : null }}
        />
      )}
    </div>
    </DuplicateNightProvider>
  );
}
