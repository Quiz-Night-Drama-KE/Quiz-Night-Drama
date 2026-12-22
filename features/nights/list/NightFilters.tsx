"use client";

import { Button } from "@/components/ui/button";
import { type DateRange, DateRangePicker } from "@/components/ui/dates/date-range-picker";
import { useViewMode, ViewToggle } from "@/components/ui/navigation/view-toggle";
import { ChoiceSelect } from "@/components/ui/select/choice-select";
import { FiltersPopover } from "@/components/ui/popovers/filters-popover";
import { SearchField } from "@/components/ui/fields/search-field";
import type { Night } from "../queries";

export type NightStatusFilter = "live" | "draft" | "played";

export type NightFilterState = { query: string; status?: NightStatusFilter; venue?: string; dates: DateRange };

/** The venue filter's value for nights with no venue (imports often have none). */
export const NO_VENUE = "__none";

export const NO_NIGHT_FILTERS: NightFilterState = { query: "", dates: {} };

/** Whether a night passes the search, status and date filters. */
export function matchesNightFilters(night: Night, { query, status, venue, dates }: NightFilterState): boolean {
  const search = query.trim().toLowerCase();
  if (search && !night.title.toLowerCase().includes(search)) return false;
  if (status && night.status !== status) return false;
  if (venue && (venue === NO_VENUE ? !!night.venue : night.venue !== venue)) return false;
  if (dates.from && night.night_date < dates.from) return false;
  if (dates.to && night.night_date > dates.to) return false;
  return true;
}

type Props = {
  nights: Night[];
  filters: NightFilterState;
  onChange: (filters: NightFilterState) => void;
  shownCount: number;
};

/**
 * Search and filters for Nights, laid out like Questions: search stays in view, status, venue and dates sit
 * behind one Filters button that shows how many are on, then the Cards / List switch.
 */
export function NightFilters({ nights, filters, onChange, shownCount }: Readonly<Props>) {
  const [view, setView] = useViewMode("plan");
  const statuses: [NightStatusFilter, string][] = [
    ...(nights.some((night) => night.status === "live") ? [["live", "Live now"] as [NightStatusFilter, string]] : []),
    ["draft", "Draft"],
    ["played", "Past"],
  ];
  const venueNames = [...new Set(nights.flatMap((night) => (night.venue ? [night.venue] : [])))].sort((a, b) => a.localeCompare(b));
  const venues: [string, string][] = [...venueNames.map((name): [string, string] => [name, name]), ...(nights.some((night) => !night.venue) ? [[NO_VENUE, "No venue"] as [string, string]] : [])];
  const years = [...new Set(nights.map((night) => night.night_date.slice(0, 4)))].sort().reverse();
  const activeCount = [filters.status, filters.venue, filters.dates.from || filters.dates.to].filter(Boolean).length;
  const isFiltered = activeCount > 0 || !!filters.query.trim();
  return (
    <div role="search" aria-label="Search and filter your nights" className="grid gap-2">
      <div className="flex items-end gap-2">
        <SearchField id="nights-search" label="Search by title" className="flex-1" placeholder="e.g. Village Market" value={filters.query} onChange={(event) => onChange({ ...filters, query: event.target.value })} />
        <FiltersPopover activeCount={activeCount}>
            <ChoiceSelect allowAny id="nights-status" label="Status" value={filters.status} options={statuses} onChange={(status) => onChange({ ...filters, status })} />
            <ChoiceSelect allowAny id="nights-venue" label="Venue" value={filters.venue} options={venues} onChange={(venue) => onChange({ ...filters, venue })} />
            <div className="grid gap-1">
              <span className="text-sm font-bold">Date</span>
              <DateRangePicker label="Date" value={filters.dates} years={years} onValueChange={(dates) => onChange({ ...filters, dates })} />
            </div>
            {isFiltered && (
              <Button variant="outline" size="sm" onClick={() => onChange(NO_NIGHT_FILTERS)}>
                Clear filters
              </Button>
            )}
        </FiltersPopover>
        <div className="mb-(--lift) shrink-0">
          <ViewToggle value={view} onChange={setView} label="Show nights as" />
        </div>
      </div>
      <p role="status" className="text-sm text-ink-600">
        {shownCount} night{shownCount === 1 ? "" : "s"}
        {isFiltered ? " match" : ""}
      </p>
    </div>
  );
}
