"use client";

import { useRouter } from "next/navigation";
import { useRef, useState, useTransition } from "react";
import { SearchIcon } from "@/components/icons";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { QUESTION_TYPE_INFO } from "@/features/questions/questionTypes";
import type { BankFilters } from "@/lib/bank/filters";
import { QUESTION_TYPES } from "@/lib/questions/types";
import { DIFFICULTIES, FilterSelect } from "./BankFilters";
import { hasLibraryFilters, libraryHref } from "./libraryParams";
import type { BankOverview } from "./types";

type Props = { filters: BankFilters; topics: BankOverview["topics"]; total: number };

/** "1 question" / "24 questions", with "match" when filtered. */
export function totalLabel(total: number, isFiltered: boolean): string {
  const what = `${total} question${total === 1 ? "" : "s"}`;
  return isFiltered ? `${what} match` : what;
}

/**
 * Search and filters for the Questions page. They live in the address (so a filtered list can be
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

  return (
    <div role="search" aria-label="Search and filter your questions" className="grid gap-3">
      <div className="grid gap-3 min-[600px]:grid-cols-2 min-[860px]:grid-cols-4">
        <div className="grid gap-1 min-[600px]:col-span-2 min-[860px]:col-span-4">
          <label htmlFor="library-keyword" className="text-sm font-bold">
            Words in the question or answer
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
        <FilterSelect id="library-topic" label="Topic" value={filters.topic} options={topicOptions} onChange={(topic) => change({ topic })} />
        <FilterSelect id="library-type" label="Type" value={filters.type} options={types} onChange={(type) => change({ type: type as BankFilters["type"] })} />
        <FilterSelect
          id="library-difficulty"
          label="Difficulty"
          value={filters.difficulty}
          options={Object.entries(DIFFICULTIES)}
          onChange={(difficulty) => change({ difficulty: difficulty as BankFilters["difficulty"] })}
        />
        <label className="flex min-h-11 cursor-pointer items-center gap-2.5 self-end text-sm font-bold">
          <Checkbox checked={!!filters.outOfDate} onCheckedChange={(checked) => change({ outOfDate: checked ? true : undefined })} />
          May be out of date
        </label>
        <label className="flex min-h-11 cursor-pointer items-center gap-2.5 self-end text-sm font-bold">
          <Checkbox checked={!!filters.archived} onCheckedChange={(checked) => change({ archived: checked ? true : undefined })} />
          Show archived
        </label>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p role="status" className="text-sm text-ink-600">
          {isPending ? "Searching…" : totalLabel(total, isFiltered)}
        </p>
        {isFiltered && (
          <button
            type="button"
            className="min-h-11 cursor-pointer rounded-sm px-1 text-sm font-bold text-indigo-700 underline underline-offset-3 outline-none focus-visible:outline-2 focus-visible:outline-(--color-focus-ring)"
            onClick={() => {
              clearTimeout(timer.current);
              setKeyword("");
              go({});
            }}
          >
            Clear filters
          </button>
        )}
      </div>
    </div>
  );
}
