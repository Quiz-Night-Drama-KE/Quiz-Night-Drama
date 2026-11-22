"use client";

import { useState } from "react";
import { SearchIcon } from "@/components/icons";
import { Button } from "@/components/ui/button";
import { InputGroup, InputGroupAddon, InputGroupInput } from "@/components/ui/input-group";
import { type DateRange, DateRangePicker } from "@/components/ui/date-range-picker";
import { NightGrid } from "./NightGrid";
import type { Night } from "./queries";

/** Past quizzes, newest first, with a title search and a date range filter. */
export function PastQuizBrowser({ nights }: Readonly<{ nights: Night[] }>) {
  const [query, setQuery] = useState("");
  const [range, setRange] = useState<DateRange>({});
  const years = [...new Set(nights.map((night) => night.night_date.slice(0, 4)))].sort((a, b) => b.localeCompare(a));

  const search = query.trim().toLowerCase();
  const shown = nights.filter(
    (night) => (!search || night.title.toLowerCase().includes(search)) && (!range.from || night.night_date >= range.from) && (!range.to || night.night_date <= range.to),
  );
  const isFiltered = !!search || !!range.from || !!range.to;
  const questionTotal = shown.reduce((sum, night) => sum + (night.questionCount ?? 0), 0);

  return (
    <div className="grid gap-4">
      <div className="flex flex-wrap items-center gap-2">
        <InputGroup className="min-w-60 flex-1">
          <InputGroupAddon>
            <SearchIcon aria-hidden className="size-4.5 text-ink-600" />
          </InputGroupAddon>
          <InputGroupInput aria-label="Search by title" placeholder="Search by title" value={query} onChange={(event) => setQuery(event.target.value)} />
        </InputGroup>
        <DateRangePicker value={range} onValueChange={setRange} years={years} className="max-[640px]:w-full" />
      </div>
      <p className="flex flex-wrap items-center gap-2 text-sm text-ink-600" aria-live="polite">
        {shown.length} quiz{shown.length === 1 ? "" : "zes"}, {questionTotal} question{questionTotal === 1 ? "" : "s"}
        {isFiltered && (
          <Button
            variant="link"
            size="sm"
            onClick={() => {
              setQuery("");
              setRange({});
            }}
          >
            Clear filters
          </Button>
        )}
      </p>
      {shown.length ? (
        <NightGrid heading="Imported quizzes" nights={shown} viewKey="library" showViewToggle />
      ) : (
        <p className="rounded-lg border-[1.5px] border-dashed border-ink-200 bg-ink-50 px-4 py-8 text-center text-ink-600">No quizzes match. Try another title or dates.</p>
      )}
    </div>
  );
}
