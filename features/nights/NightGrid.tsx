"use client";

import { PaginationFor, usePagination } from "@/components/ui/pagination";
import { NightCard } from "./NightCard";
import type { Night } from "./queries";

/** Quiz night cards, 10 at a time. */
export function NightGrid({ nights, liveGameTitle }: Readonly<{ nights: Night[]; /** On Plan: drafts get Go live. */ liveGameTitle?: string | null }>) {
  const pager = usePagination(nights);
  return (
    <div className="grid gap-3">
      <ul className="grid gap-4 min-[700px]:grid-cols-[repeat(auto-fill,minmax(310px,1fr))]">
        {pager.pageItems.map((night) => (
          <li key={night.id}>
            <NightCard night={night} liveGameTitle={liveGameTitle} />
          </li>
        ))}
      </ul>
      <PaginationFor pager={pager} label="quiz nights" />
    </div>
  );
}
