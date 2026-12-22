"use client";

import { ChevronDownIcon } from "@/components/icons";
import { ChoiceSelect } from "@/components/ui/select/choice-select";
import { SearchField } from "@/components/ui/fields/search-field";

import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/layout/collapsible";
import { type DateRange, DateRangePicker } from "@/components/ui/dates/date-range-picker";
import { QUESTION_TYPE_INFO } from "@/features/questions/questionTypes";
import { type BankFilters as Filters, NO_VENUE } from "@/lib/bank/filters";
import { QUESTION_TYPES } from "@/lib/questions/types";
import type { BankOverview } from "../types";

export const DIFFICULTIES = { easy: "Easy", medium: "Medium", hard: "Hard", unmeasured: "Not measured yet" } as const;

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
  const types: [NonNullable<Filters["type"]>, string][] = QUESTION_TYPES.filter((type) => type !== "info").map((type) => [type, QUESTION_TYPE_INFO[type].label]);
  const range: DateRange = { from: filters.from, to: filters.to };
  const activeCount = [filters.venue, filters.from || filters.to, filters.type, filters.difficulty].filter(Boolean).length;
  return (
    <div className="grid gap-3">
      <div className="grid gap-3 min-[600px]:grid-cols-2">
        <SearchField
          id="bank-keyword"
          label="Search words in the question or answer"
          className={canChooseTopic ? undefined : "min-[600px]:col-span-2"}
          placeholder="e.g. Sauti Sol"
          value={filters.keyword ?? ""}
          onChange={(event) => onChange({ ...filters, keyword: event.target.value || undefined })}
        />
        {canChooseTopic && <ChoiceSelect allowAny id="bank-topic" label="Topic" value={filters.topic} options={topics} onChange={(topic) => onChange({ ...filters, topic })} />}
      </div>
      {/* Mobile first: the less-used filters fold away so the questions stay on screen. */}
      <Collapsible className="group grid gap-3">
        <CollapsibleTrigger className="flex min-h-11 w-fit cursor-pointer items-center gap-1.5 rounded-sm text-sm font-bold text-indigo-700 outline-none focus-visible:outline-2 focus-visible:outline-(--color-focus-ring)">
          <ChevronDownIcon aria-hidden className="size-4 transition-transform group-data-open:rotate-180" />
          More filters{activeCount ? ` (${activeCount} on)` : ""}: venue, dates, type, difficulty
        </CollapsibleTrigger>
        <CollapsibleContent className="grid gap-3 min-[600px]:grid-cols-2">
          <ChoiceSelect allowAny id="bank-venue" label="Venue" value={filters.venue} options={venues} onChange={(venue) => onChange({ ...filters, venue })} />
          <div className="grid min-w-0 gap-1">
            <span className="text-sm font-bold">Played between</span>
            <DateRangePicker label="Played between" value={range} years={overview?.years ?? []} onValueChange={(next) => onChange({ ...filters, from: next.from, to: next.to })} className="w-full" />
          </div>
          <ChoiceSelect allowAny id="bank-type" label="Type" value={filters.type} options={types} onChange={(type) => onChange({ ...filters, type })} />
          <ChoiceSelect
            allowAny
            id="bank-difficulty"
            label="Difficulty"
            value={filters.difficulty}
            options={Object.entries(DIFFICULTIES) as [NonNullable<Filters["difficulty"]>, string][]}
            onChange={(difficulty) => onChange({ ...filters, difficulty })}
          />
        </CollapsibleContent>
      </Collapsible>
    </div>
  );
}
