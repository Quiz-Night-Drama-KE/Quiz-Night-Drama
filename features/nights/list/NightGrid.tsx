"use client";

import { ListPanel } from "@/components/ui/layout/list-panel";
import { PaginationFor, usePagination } from "@/components/ui/navigation/pagination";
import { useViewMode, ViewToggle } from "@/components/ui/navigation/view-toggle";
import { NightCard } from "./NightCard";
import { NightRow } from "./NightRow";
import type { NightSelection } from "./nightCardParts";
import type { Night } from "../queries";

type NightGridProps = {
  nights: Night[];
  /** On Plan: drafts get Go live. */
  liveGameTitle?: string | null;
  /** The page whose Cards / List choice this follows, e.g. "plan" or "library". */
  viewKey: string;
  /** Show the switch here; other lists on the same page follow it without their own. */
  showViewToggle?: boolean;
  /** The list's heading, shown with its count on the left of the switch, e.g. "Drafts (3)". */
  heading?: string;
  /** Tick boxes on past nights, for export. */
  selection?: NightSelection;
  /** The list's header bar (select all and bulk actions), inside the list's border like the Questions list's. */
  header?: React.ReactNode;
  /** The list is already one page from the server: show it whole and leave the pager to the page. */
  isPagedOnServer?: boolean;
};

/** Quiz nights as cards or a compact list, 10 at a time. */
export function NightGrid({
  nights,
  liveGameTitle,
  viewKey,
  showViewToggle = false,
  heading,
  selection,
  header,
  isPagedOnServer = false,
}: Readonly<NightGridProps>) {
  const pager = usePagination(nights, isPagedOnServer ? Math.max(nights.length, 1) : undefined);
  const [view, setView] = useViewMode(viewKey, "cards");
  return (
    <div className="grid gap-3">
      {(heading || showViewToggle) && (
        <div className="flex flex-wrap items-center justify-between gap-3">
          {heading ? (
            <h2 id={`${viewKey}-${heading.toLowerCase().replaceAll(/[^a-z]+/g, "-")}-heading`} className="font-display text-lg font-extrabold">
              {heading} ({nights.length})
            </h2>
          ) : (
            <span />
          )}
          {showViewToggle && (
            <ViewToggle
              value={view}
              onChange={setView}
              label="Show nights as"
            />
          )}
        </div>
      )}
      {view === "list" ? (
        <ListPanel label="Quiz nights" header={header}>
          {pager.pageItems.map((night) => (
            <li key={night.id}>
              <NightRow night={night} liveGameTitle={liveGameTitle} selection={selection} />
            </li>
          ))}
        </ListPanel>
      ) : (
        <>
          {header && <div className="overflow-hidden rounded-md border border-ink-200 [&>*]:border-b-0">{header}</div>}
          <ul
          aria-label="Quiz nights"
          className="grid gap-4 min-[700px]:grid-cols-[repeat(auto-fill,minmax(310px,1fr))]"
        >
          {pager.pageItems.map((night) => (
            <li key={night.id} className="grid">
              <NightCard night={night} liveGameTitle={liveGameTitle} selection={selection} />
            </li>
          ))}
          </ul>
        </>
      )}
      {!isPagedOnServer && <PaginationFor pager={pager} label="quiz nights" />}
    </div>
  );
}
