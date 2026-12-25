"use client";

import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/layout/collapsible";
import { Button } from "@/components/ui/button";
import type { ImportItem } from "@/lib/import/items";
import { plural } from "@/lib/format/plural";

type ImportSummaryProps = {
  readyCount: number;
  reviewedApproved: number;
  leftOut: ImportItem[];
};

/** The breakdown before importing: ready as they were, approved after review, and what's left out (which the host can look through). */
export function ImportSummary({ readyCount, reviewedApproved, leftOut }: Readonly<ImportSummaryProps>) {
  const rows = [
    { label: "Ready as they were", count: readyCount },
    { label: "Approved after review", count: reviewedApproved },
    { label: "Left out", count: leftOut.length },
  ];
  return (
    <section aria-label="Summary" className="grid gap-3">
      <dl className="grid divide-y divide-ink-200 rounded-md border border-ink-200">
        {rows.map((row) => (
          <div key={row.label} className="flex items-baseline justify-between gap-3 px-3.5 py-2.5">
            <dt className="text-ink-700">{row.label}</dt>
            <dd className="font-bold tabular-nums">{row.count}</dd>
          </div>
        ))}
      </dl>
      <LeftOutList leftOut={leftOut} />
    </section>
  );
}

/** The questions that won't come over, and why, behind a disclosure so the summary stays short. */
export function LeftOutList({ leftOut }: Readonly<{ leftOut: ImportItem[] }>) {
  if (!leftOut.length) return null;
  return (
    <Collapsible>
      <CollapsibleTrigger render={<Button variant="link" size="sm" />}>Show the {plural(leftOut.length, "question")} left out</CollapsibleTrigger>
      <CollapsibleContent>
        <ul aria-label="Left out" className="mt-2 grid max-h-60 gap-2 overflow-y-auto text-[0.92rem]">
          {leftOut.map((candidate) => (
            <li key={candidate.index} className="grid gap-0.5 border-b border-ink-200 pb-2 last:border-b-0">
              <p className="font-bold text-ink-900">{candidate.draft.text || "(No question text)"}</p>
              <p className="text-ink-600">{candidate.reason && candidate.status !== "review" ? candidate.reason : "You chose to leave it out."}</p>
            </li>
          ))}
        </ul>
      </CollapsibleContent>
    </Collapsible>
  );
}
