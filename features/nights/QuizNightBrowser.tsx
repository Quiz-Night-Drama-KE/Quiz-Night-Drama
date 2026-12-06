"use client";

import { useState } from "react";
import { SearchIcon } from "@/components/icons";
import { InputGroup, InputGroupAddon, InputGroupInput } from "@/components/ui/input-group";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { useViewMode, ViewToggle } from "@/components/ui/view-toggle";
import { NightExportBar } from "./NightExportBar";
import { NightGrid } from "./NightGrid";
import { isExportable, type NightSelection } from "./nightCardParts";
import type { Night } from "./queries";

type Filter = "all" | "live" | "draft" | "played";

const FILTERS: { value: Filter; label: string }[] = [
  { value: "all", label: "All" },
  { value: "live", label: "Live now" },
  { value: "draft", label: "Upcoming" },
  { value: "played", label: "Past" },
];

const PILL =
  "min-h-8 rounded-pill border-[1.5px] border-ink-200 bg-white px-3 text-ink-900 hover:bg-white hover:text-ink-900 data-pressed:border-indigo-700 data-pressed:bg-indigo-50 data-pressed:text-indigo-700";

/**
 * Every quiz night in one list: the live one first, then newest first. Upcoming (drafts) and past nights,
 * whether run in the app or imported (imports carry an Imported chip), narrowed by a filter and a title search.
 */
export function QuizNightBrowser({
  nights,
  liveGameTitle,
}: Readonly<{ nights: Night[]; liveGameTitle: string | null }>) {
  const [filter, setFilter] = useState<Filter>("all");
  const [query, setQuery] = useState("");
  // Past nights ticked for export, kept across filters and pages.
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  // The switch sits beside the filters; the list below follows the same choice.
  const [view, setView] = useViewMode("plan");
  const search = query.trim().toLowerCase();
  const matching = search ? nights.filter((night) => night.title.toLowerCase().includes(search)) : nights;
  // The live night first, then newest first.
  const sorted = [...matching].sort((a, b) => Number(b.status === "live") - Number(a.status === "live") || b.night_date.localeCompare(a.night_date));
  const countOf = (value: Filter) => (value === "all" ? matching.length : matching.filter((night) => night.status === value).length);
  const shown = filter === "all" ? sorted : sorted.filter((night) => night.status === filter);
  const emptyMessage = search
    ? "No nights match that title. Try other words."
    : filter === "draft"
      ? "Nothing coming up. Start a new quiz night from Create."
      : "No past nights yet. A night shows here once you’ve run it, or when you import a past quiz.";
  const selectableIds = shown.filter(isExportable).map((night) => night.id);
  const selection: NightSelection = {
    isSelected: (nightId) => selectedIds.includes(nightId),
    toggle: (nightId, selected) => setSelectedIds((ids) => (selected ? [...ids.filter((other) => other !== nightId), nightId] : ids.filter((other) => other !== nightId))),
  };
  const selectAll = (selected: boolean) =>
    setSelectedIds((ids) => (selected ? [...new Set([...ids, ...selectableIds])] : ids.filter((nightId) => !selectableIds.includes(nightId))));
  return (
    <div className="grid gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <ToggleGroup
          aria-label="Show"
          value={[filter]}
          onValueChange={(values: string[]) => {
            const next = values.at(-1) as Filter | undefined;
            if (next) setFilter(next);
          }}
          className="flex-wrap gap-1.5"
        >
          {/* Live now only while a night is running. */}
          {FILTERS.filter(({ value }) => value !== "live" || nights.some((night) => night.status === "live")).map(({ value, label }) => (
            <ToggleGroupItem key={value} value={value} size="sm" className={PILL}>
              {label} ({countOf(value)})
            </ToggleGroupItem>
          ))}
        </ToggleGroup>
        <div className="flex flex-wrap items-center gap-2 max-[640px]:w-full">
          <InputGroup className="min-w-56 flex-1">
            <InputGroupAddon>
              <SearchIcon aria-hidden className="size-4.5 text-ink-600" />
            </InputGroupAddon>
            <InputGroupInput aria-label="Search by title" placeholder="Search by title" value={query} onChange={(event) => setQuery(event.target.value)} />
          </InputGroup>
          <ViewToggle value={view} onChange={setView} label="Show nights as" />
        </div>
      </div>
      <NightExportBar selectableIds={selectableIds} selectedIds={selectedIds} onSelectAll={selectAll} onClear={() => setSelectedIds([])} />
      {shown.length ? (
        <NightGrid nights={shown} liveGameTitle={liveGameTitle} viewKey="plan" selection={selection} />
      ) : (
        <p className="rounded-lg border-[1.5px] border-dashed border-ink-200 bg-ink-50 px-4 py-8 text-center text-ink-600">{emptyMessage}</p>
      )}
    </div>
  );
}
