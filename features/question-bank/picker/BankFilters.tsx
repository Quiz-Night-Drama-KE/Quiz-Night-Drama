"use client";

import { ChevronDownIcon, SearchIcon } from "@/components/icons";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/layout/collapsible";
import { type DateRange, DateRangePicker } from "@/components/ui/dates/date-range-picker";
import { Input } from "@/components/ui/inputs/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select/select";
import { QUESTION_TYPE_INFO } from "@/features/questions/questionTypes";
import { type BankFilters as Filters, NO_VENUE } from "@/lib/bank/filters";
import { QUESTION_TYPES } from "@/lib/questions/types";
import type { BankOverview } from "../types";

const ANY = "any";
export const DIFFICULTIES = { easy: "Easy", medium: "Medium", hard: "Hard", unmeasured: "Not measured yet" } as const;

type FilterSelectProps = { id: string; label: string; value: string | undefined; options: [string, string][]; onChange: (value: string | undefined) => void };

/** A labelled select with an "Any" choice that clears the filter. */
export function FilterSelect({ id, label, value, options, onChange }: Readonly<FilterSelectProps>) {
  const labels = new Map(options);
  return (
    <div className="grid min-w-0 gap-1">
      <label htmlFor={id} className="text-sm font-bold">
        {label}
      </label>
      <Select value={value ?? ANY} onValueChange={(next: string | null) => onChange(!next || next === ANY ? undefined : next)}>
        <SelectTrigger id={id} className="w-full">
          <SelectValue>{(current: string) => labels.get(current) ?? `Any ${label.toLowerCase()}`}</SelectValue>
        </SelectTrigger>
        <SelectContent alignItemWithTrigger={false}>
          <SelectItem value={ANY}>Any {label.toLowerCase()}</SelectItem>
          {options.map(([optionValue, optionLabel]) => (
            <SelectItem key={optionValue} value={optionValue}>
              {optionLabel}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}

type BankFiltersProps = {
  filters: Filters;
  overview: BankOverview | null;
  /** Only general-knowledge rounds choose a topic; other rounds always search their own. */
  canChooseTopic: boolean;
  onChange: (filters: Filters) => void;
};

/** Words, venue, dates, type and difficulty; a topic too for general-knowledge rounds. */
export function BankFilters({ filters, overview, canChooseTopic, onChange }: Readonly<BankFiltersProps>) {
  const topics: [string, string][] = (overview?.topics ?? []).map((topic) => [topic.name, `${topic.name} (${topic.count})`]);
  const venues: [string, string][] = [
    ...(overview?.venues ?? []).map((venue): [string, string] => [venue, venue]),
    ...(overview?.hasNoVenue ? [[NO_VENUE, "No venue (imported)"] as [string, string]] : []),
  ];
  const types: [string, string][] = QUESTION_TYPES.filter((type) => type !== "info").map((type) => [type, QUESTION_TYPE_INFO[type].label]);
  const range: DateRange = { from: filters.from, to: filters.to };
  const activeCount = [filters.venue, filters.from || filters.to, filters.type, filters.difficulty].filter(Boolean).length;
  return (
    <div className="grid gap-3">
      <div className="grid gap-3 min-[600px]:grid-cols-2">
        <div className={canChooseTopic ? "grid gap-1" : "grid gap-1 min-[600px]:col-span-2"}>
          <label htmlFor="bank-keyword" className="text-sm font-bold">
            Search words in the question or answer
          </label>
          <div className="relative">
            <SearchIcon aria-hidden className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-ink-600" />
            <Input id="bank-keyword" className="pl-9" placeholder="e.g. Sauti Sol" value={filters.keyword ?? ""} onChange={(event) => onChange({ ...filters, keyword: event.target.value || undefined })} />
          </div>
        </div>
        {canChooseTopic && <FilterSelect id="bank-topic" label="Topic" value={filters.topic} options={topics} onChange={(topic) => onChange({ ...filters, topic })} />}
      </div>
      {/* Mobile first: the less-used filters fold away so the questions stay on screen. */}
      <Collapsible className="group grid gap-3">
        <CollapsibleTrigger className="flex min-h-11 w-fit cursor-pointer items-center gap-1.5 rounded-sm text-sm font-bold text-indigo-700 outline-none focus-visible:outline-2 focus-visible:outline-(--color-focus-ring)">
          <ChevronDownIcon aria-hidden className="size-4 transition-transform group-data-open:rotate-180" />
          More filters{activeCount ? ` (${activeCount} on)` : ""}: venue, dates, type, difficulty
        </CollapsibleTrigger>
        <CollapsibleContent className="grid gap-3 min-[600px]:grid-cols-2">
          <FilterSelect id="bank-venue" label="Venue" value={filters.venue} options={venues} onChange={(venue) => onChange({ ...filters, venue })} />
          <div className="grid min-w-0 gap-1">
            <span className="text-sm font-bold">Played between</span>
            <DateRangePicker label="Played between" value={range} years={overview?.years ?? []} onValueChange={(next) => onChange({ ...filters, from: next.from, to: next.to })} className="w-full" />
          </div>
          <FilterSelect id="bank-type" label="Type" value={filters.type} options={types} onChange={(type) => onChange({ ...filters, type: type as Filters["type"] })} />
          <FilterSelect
            id="bank-difficulty"
            label="Difficulty"
            value={filters.difficulty}
            options={Object.entries(DIFFICULTIES)}
            onChange={(difficulty) => onChange({ ...filters, difficulty: difficulty as Filters["difficulty"] })}
          />
        </CollapsibleContent>
      </Collapsible>
    </div>
  );
}
