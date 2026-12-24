"use client";

import { ChoiceSelect } from "@/components/ui/select/choice-select";
import { SearchField } from "@/components/ui/fields/search-field";
import { Button } from "@/components/ui/button";
import { FiltersPopover } from "@/components/ui/popovers/filters-popover";
import type { VenueRow } from "./queries";

export type VenueActivity = "all" | "played" | "planned" | "unused";
export type VenueSort = "newest" | "most-played" | "recent" | "name";
export type VenueFilterState = { query: string; activity: VenueActivity; sort: VenueSort };

export const NO_VENUE_FILTERS: VenueFilterState = { query: "", activity: "all", sort: "newest" };

const ACTIVITIES: [VenueActivity, string][] = [
  ["all", "All venues"],
  ["played", "Played"],
  ["planned", "Planned"],
  ["unused", "Unused"],
];

const SORTS: [VenueSort, string][] = [
  ["newest", "Newest"],
  ["most-played", "Most played"],
  ["recent", "Last played"],
  ["name", "A to Z"],
];

function matchesActivity(venue: VenueRow, activity: VenueActivity): boolean {
  if (activity === "played") return venue.playedCount > 0;
  if (activity === "planned") return venue.plannedCount > 0 || venue.isLive;
  if (activity === "unused") return venue.nightCount === 0;
  return true;
}

/** The venues that match the search and filter, in the chosen order. Venues arrive newest first. */
export function filterVenues(venues: VenueRow[], { query, activity, sort }: VenueFilterState): VenueRow[] {
  const search = query.trim().toLowerCase();
  const shown = venues.filter((venue) => (!search || venue.name.toLowerCase().includes(search)) && matchesActivity(venue, activity));
  if (sort === "most-played") return shown.toSorted((a, b) => b.playedCount - a.playedCount);
  if (sort === "recent") return shown.toSorted((a, b) => (b.lastPlayedOn ?? "").localeCompare(a.lastPlayedOn ?? ""));
  if (sort === "name") return shown.toSorted((a, b) => a.name.localeCompare(b.name));
  return shown;
}

/** Search by name stays in view; what's happened at each venue and the order sit behind one Filters button. */
export function VenueFilters({ filters, onChange }: Readonly<{ filters: VenueFilterState; onChange: (filters: VenueFilterState) => void }>) {
  const activeCount = [filters.activity !== NO_VENUE_FILTERS.activity, filters.sort !== NO_VENUE_FILTERS.sort].filter(Boolean).length;
  return (
    <div role="search" aria-label="Search and filter your venues" className="flex items-end gap-2">
      <SearchField id="venues-search" label="Search by name" className="flex-1" placeholder="e.g. The Junction" value={filters.query} onChange={(event) => onChange({ ...filters, query: event.target.value })} />
      <FiltersPopover activeCount={activeCount}>
        <ChoiceSelect id="venues-show" label="Show" value={filters.activity} options={ACTIVITIES} onChange={(activity) => onChange({ ...filters, activity })} />
        <ChoiceSelect id="venues-sort" label="Sort" value={filters.sort} options={SORTS} onChange={(sort) => onChange({ ...filters, sort })} />
        {activeCount > 0 && (
          <Button variant="outline" size="sm" onClick={() => onChange({ ...filters, activity: NO_VENUE_FILTERS.activity, sort: NO_VENUE_FILTERS.sort })}>
            Clear filters
          </Button>
        )}
      </FiltersPopover>
    </div>
  );
}
