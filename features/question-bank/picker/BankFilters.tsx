"use client";

import { SearchField } from "@/components/ui/fields/search-field";
import { type DateRange, DateRangePicker } from "@/components/ui/dates/date-range-picker";
import { type FilterChip, FiltersPopover } from "@/components/ui/popovers/filters-popover";
import { ChoiceSelect } from "@/components/ui/select/choice-select";
import { type BankFilters as Filters, NO_VENUE } from "@/lib/bank/filters";
import { formatShortDate } from "@/lib/nights/title";
import { QUESTION_TYPES, type QuestionType } from "@/lib/questions/types";
import { QUESTION_TYPE_INFO } from "@/features/questions/questionTypes";
import type { BankOverview } from "../types";

/** The types a host can narrow to, by the names the question editor uses. */
const TYPE_OPTIONS = QUESTION_TYPES.map((type): [QuestionType, string] => [type, QUESTION_TYPE_INFO[type].label]);

export const DIFFICULTIES = { easy: "Easy", medium: "Medium", hard: "Hard", unmeasured: "Not measured yet" } as const;

/** The filters that are on, as chips: each one's key is what to clear. */
export function bankFilterChips(filters: Filters): (FilterChip & { key: "type" | "venue" | "dates" | "difficulty" })[] {
  const dates = [filters.from, filters.to].map((date) => (date ? formatShortDate(date) : "")).join(" to ");
  return [
    ...(filters.type ? [{ key: "type" as const, label: `Type: ${QUESTION_TYPE_INFO[filters.type].label}` }] : []),
    ...(filters.venue ? [{ key: "venue" as const, label: `Venue: ${filters.venue === NO_VENUE ? "No venue" : filters.venue}` }] : []),
    ...(filters.from || filters.to ? [{ key: "dates" as const, label: `Played: ${dates.replace(/^ to /, "until ").replace(/ to $/, " onwards")}` }] : []),
    ...(filters.difficulty ? [{ key: "difficulty" as const, label: `Difficulty: ${DIFFICULTIES[filters.difficulty]}` }] : []),
  ];
}

/** Turns one chip's filter off. */
export function withoutChip(filters: Filters, key: string): Filters {
  if (key === "dates") return { ...filters, from: undefined, to: undefined };
  return { ...filters, [key]: undefined };
}

type BankFiltersProps = {
  filters: Filters;
  overview: BankOverview | null;
  onChange: (filters: Filters) => void;
};

/** Search, with type, venue, dates and difficulty behind the shared Filters button, as on the Questions page. */
export function BankFilters({ filters, overview, onChange }: Readonly<BankFiltersProps>) {
  const venues: [string, string][] = [
    ...(overview?.venues ?? []).map((venue): [string, string] => [venue, venue]),
    ...(overview?.hasNoVenue ? [[NO_VENUE, "No venue (imported)"] as [string, string]] : []),
  ];
  const range: DateRange = { from: filters.from, to: filters.to };
  return (
    <div className="flex flex-wrap items-end gap-2">
      <SearchField
        id="bank-keyword"
        label="Search questions and answers"
        className="min-w-[min(100%,16rem)] flex-1"
        placeholder="e.g. Sauti Sol"
        value={filters.keyword ?? ""}
        onChange={(event) => onChange({ ...filters, keyword: event.target.value || undefined })}
      />
      <FiltersPopover activeCount={bankFilterChips(filters).length}>
        <ChoiceSelect allowAny id="bank-type" label="Type" value={filters.type} options={TYPE_OPTIONS} onChange={(type) => onChange({ ...filters, type })} />
        <ChoiceSelect allowAny id="bank-venue" label="Venue" value={filters.venue} options={venues} onChange={(venue) => onChange({ ...filters, venue })} />
        <div className="grid min-w-0 gap-1">
          <span className="text-sm font-bold">Played between</span>
          <DateRangePicker label="Played between" value={range} years={overview?.years ?? []} onValueChange={(next) => onChange({ ...filters, from: next.from, to: next.to })} className="w-full" />
        </div>
        <ChoiceSelect
          allowAny
          id="bank-difficulty"
          label="Difficulty"
          value={filters.difficulty}
          options={Object.entries(DIFFICULTIES) as [NonNullable<Filters["difficulty"]>, string][]}
          onChange={(difficulty) => onChange({ ...filters, difficulty })}
        />
      </FiltersPopover>
    </div>
  );
}
