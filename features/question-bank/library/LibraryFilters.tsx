"use client";

import { useRouter } from "next/navigation";
import { useRef, useState, useTransition } from "react";
import { FiltersIcon, SearchIcon } from "@/components/icons";
import { Button } from "@/components/ui/button";
import { Chip } from "@/components/ui/feedback/badge";
import { Checkbox } from "@/components/ui/inputs/checkbox";
import { Input } from "@/components/ui/inputs/input";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popovers/popover";
import { QUESTION_TYPE_INFO } from "@/features/questions/questionTypes";
import type { BankFilters } from "@/lib/bank/filters";
import { QUESTION_TYPES } from "@/lib/questions/types";
import { DIFFICULTIES, FilterSelect } from "../picker/BankFilters";
import { hasLibraryFilters, libraryHref } from "../libraryData/libraryParams";
import type { BankOverview } from "../types";

type Props = { filters: BankFilters; topics: BankOverview["topics"]; total: number };

/** "1 question" / "24 questions", with "match" when filtered. */
export function totalLabel(total: number, isFiltered: boolean): string {
  const what = `${total} question${total === 1 ? "" : "s"}`;
  return isFiltered ? `${what} match` : what;
}

/**
 * Search and filters for the Questions page: search stays in view, the rest sit behind one Filters button
 * that shows how many are on. They live in the address (so a filtered list can be
 * bookmarked or shared and Back works), and the server returns the matching page.
 */
export function LibraryFilters({ filters, topics, total }: Readonly<Props>) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [keyword, setKeyword] = useState(filters.keyword ?? "");
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  const go = (next: BankFilters) => startTransition(() => router.replace(libraryHref(next)));
  const change = (patch: Partial<BankFilters>) => go({ ...filters, keyword: keyword.trim() || undefined, ...patch });

  const topicOptions: [string, string][] = topics.map((topic) => [topic.name, `${topic.name} (${topic.count})`]);
  if (filters.topic && !topics.some((topic) => topic.name.toLowerCase() === filters.topic?.toLowerCase())) topicOptions.push([filters.topic, filters.topic]);
  const types: [string, string][] = QUESTION_TYPES.filter((type) => type !== "info").map((type) => [type, QUESTION_TYPE_INFO[type].label]);
  const isFiltered = hasLibraryFilters(filters);
  const activeCount = [filters.topic, filters.type, filters.difficulty, filters.outOfDate, filters.archived].filter(Boolean).length;

  return (
    <div role="search" aria-label="Search and filter your questions" className="grid gap-2">
      <div className="flex items-end gap-2">
        <div className="grid min-w-0 flex-1 gap-1">
          <label htmlFor="library-keyword" className="text-sm font-bold">
            Search words in the question or answer
          </label>
          <div className="relative">
            <SearchIcon aria-hidden className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-ink-600" />
            <Input
              id="library-keyword"
              type="search"
              className="pl-9"
              placeholder="e.g. Sauti Sol"
              value={keyword}
              onChange={(event) => {
                setKeyword(event.target.value);
                clearTimeout(timer.current);
                const typed = event.target.value.trim();
                timer.current = setTimeout(() => go({ ...filters, keyword: typed || undefined }), 300);
              }}
            />
          </div>
        </div>
        <Popover>
          <PopoverTrigger render={<Button variant="outline" className="mb-(--lift) shrink-0" />}>
            <FiltersIcon aria-hidden />
            Filters
            {activeCount > 0 && (
              <Chip variant="info" className="tabular-nums" aria-label={`${activeCount} on`}>
                {activeCount}
              </Chip>
            )}
          </PopoverTrigger>
          <PopoverContent align="end" className="w-[min(20rem,calc(100vw-1.5rem))] gap-3 p-3">
            <FilterSelect id="library-topic" label="Topic" value={filters.topic} options={topicOptions} onChange={(topic) => change({ topic })} />
            <FilterSelect id="library-type" label="Type" value={filters.type} options={types} onChange={(type) => change({ type: type as BankFilters["type"] })} />
            <FilterSelect
              id="library-difficulty"
              label="Difficulty"
              value={filters.difficulty}
              options={Object.entries(DIFFICULTIES)}
              onChange={(difficulty) => change({ difficulty: difficulty as BankFilters["difficulty"] })}
            />
            <label className="flex min-h-11 cursor-pointer items-center gap-2.5 text-sm font-bold">
              <Checkbox checked={!!filters.outOfDate} onCheckedChange={(checked) => change({ outOfDate: checked ? true : undefined })} />
              May be out of date
            </label>
            <label className="flex min-h-11 cursor-pointer items-center gap-2.5 text-sm font-bold">
              <Checkbox checked={!!filters.archived} onCheckedChange={(checked) => change({ archived: checked ? true : undefined })} />
              Show archived
            </label>
            {isFiltered && (
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  clearTimeout(timer.current);
                  setKeyword("");
                  go({});
                }}
              >
                Clear filters
              </Button>
            )}
          </PopoverContent>
        </Popover>
      </div>
      <p role="status" className="text-sm text-ink-600">
        {isPending ? "Searching…" : totalLabel(total, isFiltered)}
      </p>
    </div>
  );
}
