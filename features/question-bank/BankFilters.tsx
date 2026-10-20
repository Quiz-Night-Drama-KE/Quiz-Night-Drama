"use client";

import { SearchIcon } from "@/components/icons";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { QUESTION_TYPE_INFO } from "@/features/questions/questionTypes";
import type { BankFilters as Filters } from "@/lib/bank/filters";
import { QUESTION_TYPES } from "@/lib/questions/types";
import type { BankOverview } from "./types";

const ANY = "any";
const DIFFICULTIES = { easy: "Easy", medium: "Medium", hard: "Hard", unmeasured: "Not measured yet" } as const;

type FilterSelectProps = { id: string; label: string; value: string | undefined; options: [string, string][]; onChange: (value: string | undefined) => void };

/** A labelled select with an "Any" choice that clears the filter. */
function FilterSelect({ id, label, value, options, onChange }: Readonly<FilterSelectProps>) {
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

/** Topic, words in the question, type and measured difficulty. */
export function BankFilters({ filters, overview, onChange }: Readonly<{ filters: Filters; overview: BankOverview | null; onChange: (filters: Filters) => void }>) {
  const topics: [string, string][] = (overview?.topics ?? []).map((topic) => [topic.name, `${topic.name} (${topic.count})`]);
  const types: [string, string][] = QUESTION_TYPES.filter((type) => type !== "info").map((type) => [type, QUESTION_TYPE_INFO[type].label]);
  return (
    <div className="grid gap-3 min-[600px]:grid-cols-2">
      <FilterSelect id="bank-topic" label="Topic" value={filters.topic} options={topics} onChange={(topic) => onChange({ ...filters, topic })} />
      <div className="grid gap-1">
        <label htmlFor="bank-keyword" className="text-sm font-bold">
          Words in the question or answer
        </label>
        <div className="relative">
          <SearchIcon aria-hidden className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-ink-600" />
          <Input id="bank-keyword" className="pl-9" placeholder="e.g. Sauti Sol" value={filters.keyword ?? ""} onChange={(event) => onChange({ ...filters, keyword: event.target.value || undefined })} />
        </div>
      </div>
      <FilterSelect id="bank-type" label="Type" value={filters.type} options={types} onChange={(type) => onChange({ ...filters, type: type as Filters["type"] })} />
      <FilterSelect
        id="bank-difficulty"
        label="Difficulty"
        value={filters.difficulty}
        options={Object.entries(DIFFICULTIES)}
        onChange={(difficulty) => onChange({ ...filters, difficulty: difficulty as Filters["difficulty"] })}
      />
    </div>
  );
}
