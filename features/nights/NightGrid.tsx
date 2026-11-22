"use client";

import { PaginationFor, usePagination } from "@/components/ui/pagination";
import { useViewMode, ViewToggle } from "@/components/ui/view-toggle";
import { NightCard, NightRow } from "./NightCard";
import type { Night } from "./queries";

type NightGridProps = {
  nights: Night[];
  /** On Plan: drafts get Go live. */
  liveGameTitle?: string | null;
  /** The page whose Cards / List choice this follows, e.g. "plan" or "library". */
  viewKey: string;
  /** Show the switch here; other lists on the same page follow it without their own. */
  showViewToggle?: boolean;
  /** Shown on the left of the switch, e.g. a section heading. */
  heading?: React.ReactNode;
};

/** Quiz nights as cards or a compact list, 10 at a time. */
export function NightGrid({ nights, liveGameTitle, viewKey, showViewToggle = false, heading }: Readonly<NightGridProps>) {
  const pager = usePagination(nights);
  const [view, setView] = useViewMode(viewKey);
  return (
    <div className="grid gap-3">
      {(heading || showViewToggle) && (
        <div className="flex flex-wrap items-center justify-between gap-3">
          {heading ?? <span />}
          {showViewToggle && <ViewToggle value={view} onChange={setView} label="Show nights as" />}
        </div>
      )}
      {view === "list" ? (
        <ul aria-label="Quiz nights" className="divide-y divide-ink-100 overflow-hidden rounded-lg border border-ink-200 bg-white">
          {pager.pageItems.map((night) => (
            <li key={night.id}>
              <NightRow night={night} liveGameTitle={liveGameTitle} />
            </li>
          ))}
        </ul>
      ) : (
        <ul aria-label="Quiz nights" className="grid gap-4 min-[700px]:grid-cols-[repeat(auto-fill,minmax(310px,1fr))]">
          {pager.pageItems.map((night) => (
            <li key={night.id}>
              <NightCard night={night} liveGameTitle={liveGameTitle} />
            </li>
          ))}
        </ul>
      )}
      <PaginationFor pager={pager} label="quiz nights" />
    </div>
  );
}
