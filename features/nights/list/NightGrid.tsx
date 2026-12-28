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
  liveGameTitle?: string | null;
  viewKey: string;
  showViewToggle?: boolean;
  heading?: string;
  selection?: NightSelection;
  header?: React.ReactNode;
  isPagedOnServer?: boolean;
};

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
