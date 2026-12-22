"use client";

import { useRouter } from "next/navigation";
import { useRef, useState, useTransition } from "react";
import { XIcon } from "@/components/icons";
import { Button } from "@/components/ui/button";
import { ChoiceSelect } from "@/components/ui/select/choice-select";
import { FiltersPopover } from "@/components/ui/popovers/filters-popover";
import { SearchField } from "@/components/ui/fields/search-field";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/navigation/tabs";
import type { BankFilters, LibrarySort } from "@/lib/bank/filters";
import { DIFFICULTIES } from "../picker/BankFilters";
import { libraryHref } from "../libraryData/libraryParams";
import type { BankOverview } from "../types";

type ViewCounts = { all: number; outOfDate: number; archived: number };
type Props = { filters: BankFilters; topics: BankOverview["topics"]; total: number; counts: ViewCounts };
type View = "all" | "outdated" | "archived";

const SORTS: [LibrarySort | "newest", string][] = [
  ["newest", "Newest"],
  ["most-asked", "Most asked"],
  ["least-asked", "Least asked"],
  ["hardest", "Hardest"],
  ["az", "A to Z"],
];

/** "1 question" / "24 questions", with "match" when filtered. */
export function totalLabel(total: number, isFiltered: boolean): string {
  const what = `${total} question${total === 1 ? "" : "s"}`;
  return isFiltered ? `${what} match` : what;
}

const viewOf = (filters: BankFilters): View => (filters.archived ? "archived" : filters.outOfDate ? "outdated" : "all");

/**
 * The Questions page's controls: All, May be out of date and Archived as tabs with their counts, then search,
 * Sort and Filters, with each filter that's on shown as a chip that removes it. They live in the address (so a
 * filtered list can be bookmarked or shared and Back works), and the server returns the matching page.
 */
export function LibraryFilters({ filters, topics, total, counts }: Readonly<Props>) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [keyword, setKeyword] = useState(filters.keyword ?? "");
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  const go = (next: BankFilters) => startTransition(() => router.replace(libraryHref(next)));
  const change = (patch: Partial<BankFilters>) => go({ ...filters, keyword: keyword.trim() || undefined, ...patch });

  const topicOptions: [string, string][] = topics.map((topic) => [topic.name, `${topic.name} (${topic.count})`]);
  if (filters.topic && !topics.some((topic) => topic.name.toLowerCase() === filters.topic?.toLowerCase())) topicOptions.push([filters.topic, filters.topic]);
  const chips: { key: keyof BankFilters; label: string }[] = [
    ...(filters.topic ? [{ key: "topic" as const, label: `Topic: ${filters.topic}` }] : []),
    ...(filters.difficulty ? [{ key: "difficulty" as const, label: `Difficulty: ${DIFFICULTIES[filters.difficulty]}` }] : []),
  ];
  const isFiltered = chips.length > 0 || !!filters.keyword;

  return (
    <div role="search" aria-label="Search and filter your questions" className="grid gap-3">
      <Tabs value={viewOf(filters)} onValueChange={(view) => change({ outOfDate: view === "outdated" || undefined, archived: view === "archived" || undefined })}>
        <TabsList aria-label="Which questions">
          <TabsTrigger value="all">All ({counts.all})</TabsTrigger>
          <TabsTrigger value="outdated">May be out of date ({counts.outOfDate})</TabsTrigger>
          {/* Questions are deleted now, not archived: the tab stays only while older archived ones are left to restore or delete. */}
          {(counts.archived > 0 || filters.archived) && <TabsTrigger value="archived">Archived ({counts.archived})</TabsTrigger>}
        </TabsList>
      </Tabs>
      <div className="flex flex-wrap items-end gap-2">
        <SearchField
              id="library-keyword"
              label="Search questions and answers"
              className="min-w-[min(100%,16rem)] flex-1"
              placeholder="e.g. Sauti Sol"
              value={keyword}
              onChange={(event) => {
                setKeyword(event.target.value);
                clearTimeout(timer.current);
                const typed = event.target.value.trim();
                timer.current = setTimeout(() => go({ ...filters, keyword: typed || undefined }), 300);
              }}
            />
        <ChoiceSelect id="library-sort" label="Sort" className="w-40" value={filters.sort ?? "newest"} options={SORTS} onChange={(next) => change({ sort: next === "newest" ? undefined : next })} />
        <FiltersPopover activeCount={chips.length}>
            <ChoiceSelect allowAny id="library-topic" label="Topic" value={filters.topic} options={topicOptions} onChange={(topic) => change({ topic })} />
            <ChoiceSelect
              allowAny
              id="library-difficulty"
              label="Difficulty"
              value={filters.difficulty}
              options={Object.entries(DIFFICULTIES) as [NonNullable<BankFilters["difficulty"]>, string][]}
              onChange={(difficulty) => change({ difficulty })}
            />
        </FiltersPopover>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <p role="status" className="text-sm text-ink-600">
          {isPending ? "Searching…" : totalLabel(total, isFiltered)}
        </p>
        {chips.map((chip) => (
          <button
            key={chip.key}
            type="button"
            onClick={() => change({ [chip.key]: undefined })}
            aria-label={`Remove ${chip.label}`}
            className="inline-flex min-h-8 cursor-pointer items-center gap-1 rounded-pill bg-indigo-100 px-2.5 text-sm font-bold text-indigo-700 hover:bg-indigo-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-(--color-focus-ring)"
          >
            {chip.label}
            <XIcon aria-hidden className="size-3.5" />
          </button>
        ))}
        {isFiltered && (
          <Button
            variant="link"
            size="sm"
            className="px-0"
            onClick={() => {
              clearTimeout(timer.current);
              setKeyword("");
              go({ outOfDate: filters.outOfDate, archived: filters.archived, sort: filters.sort });
            }}
          >
            Clear all
          </Button>
        )}
      </div>
    </div>
  );
}
