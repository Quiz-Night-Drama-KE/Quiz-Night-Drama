"use client";

import { PaginationFor, usePagination } from "@/components/ui/pagination";
import { nightSummary } from "@/lib/nights/title";
import type { ReadyNight } from "./queries";
import { StartNightButton } from "./StartNightButton";

/** Nights ready to start, 10 at a time. */
export function ReadyNightList({ nights }: Readonly<{ nights: ReadyNight[] }>) {
  const pager = usePagination(nights);
  return (
    <div className="grid gap-3">
      <ul className="grid gap-3">
        {pager.pageItems.map((night) => (
          <li key={night.id} className="flex flex-wrap items-center justify-between gap-4 rounded-lg border border-ink-200 bg-white p-4">
            <div>
              <h2 className="font-display text-lg font-extrabold">{night.title}</h2>
              <p className="text-sm text-ink-600">{nightSummary(night)}</p>
            </div>
            <StartNightButton nightId={night.id} />
          </li>
        ))}
      </ul>
      <PaginationFor pager={pager} label="quiz nights" />
    </div>
  );
}
