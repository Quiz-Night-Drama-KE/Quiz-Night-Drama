"use client";

import { useState } from "react";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { useViewMode, ViewToggle } from "@/components/ui/view-toggle";
import { NightGrid } from "./NightGrid";
import type { Night } from "./queries";

type Filter = "all" | "live" | "draft" | "played";

const FILTERS: { value: Filter; label: string }[] = [
  { value: "all", label: "All" },
  { value: "live", label: "Live now" },
  { value: "draft", label: "Drafts" },
  { value: "played", label: "Past quizzes" },
];

const PILL =
  "min-h-8 rounded-pill border-[1.5px] border-ink-200 bg-white px-3 text-ink-900 hover:bg-white hover:text-ink-900 data-pressed:border-indigo-700 data-pressed:bg-indigo-50 data-pressed:text-indigo-700";

/** Every quiz night made in the app in one list (the live one first, then newest first), narrowed by a filter. */
export function QuizNightBrowser({
  nights,
  liveGameTitle,
}: Readonly<{ nights: Night[]; liveGameTitle: string | null }>) {
  const [filter, setFilter] = useState<Filter>("all");
  // The switch sits beside the filters; the list below follows the same choice.
  const [view, setView] = useViewMode("plan");
  // The live night first, then newest first.
  const sorted = [...nights].sort((a, b) => Number(b.status === "live") - Number(a.status === "live") || b.night_date.localeCompare(a.night_date));
  const countOf = (value: Filter) =>
    value === "all"
      ? nights.length
      : nights.filter((night) => night.status === value).length;
  const shown =
    filter === "all"
      ? sorted
      : sorted.filter((night) => night.status === filter);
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
        {FILTERS.filter(({ value }) => value !== "live" || countOf("live") > 0).map(({ value, label }) => (
            <ToggleGroupItem
              key={value}
              value={value}
              size="sm"
              className={PILL}
            >
              {label} ({countOf(value)})
            </ToggleGroupItem>
          ))}
        </ToggleGroup>
        <ViewToggle value={view} onChange={setView} label="Show nights as" />
      </div>
      {shown.length ? (
        <NightGrid
          nights={shown}
          liveGameTitle={liveGameTitle}
          viewKey="plan"
        />
      ) : (
        <p className="rounded-lg border-[1.5px] border-dashed border-ink-200 bg-ink-50 px-4 py-8 text-center text-ink-600">
          {filter === "draft"
            ? "No drafts. Start a new quiz night to plan one."
            : "No past quizzes yet. A quiz night shows here once you’ve run it and closed it."}
        </p>
      )}
    </div>
  );
}
