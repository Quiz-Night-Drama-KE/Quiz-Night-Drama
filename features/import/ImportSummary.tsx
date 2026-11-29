"use client";

import { CheckIcon, XIcon } from "@/components/icons";
import type { ImportStatus } from "@/lib/import/items";
import { plural } from "./review";

type ImportSummaryProps = {
  title: string;
  counts: Record<ImportStatus, number>;
  approvedCount: number;
  reviewedApproved: number;
  leftOut: number;
};

/** The summary shown before importing: how many are ready, reviewed, or left out. */
export function ImportSummary({ title, counts, approvedCount, reviewedApproved, leftOut }: Readonly<ImportSummaryProps>) {
  return (
    <section aria-label="Summary" className="grid gap-3 rounded-lg border border-ink-200 bg-ink-50 p-4">
      <p className="font-display text-lg leading-tight font-extrabold">
        {plural(approvedCount, "question")} will be added to “{title}”
      </p>
      <ul className="grid gap-1.5 text-ink-700">
        <li className="flex items-center gap-2">
          <CheckIcon aria-hidden className="size-4 text-success" />
          {counts.ready} ready as they were
        </li>
        {reviewedApproved > 0 && (
          <li className="flex items-center gap-2">
            <CheckIcon aria-hidden className="size-4 text-success" />
            {reviewedApproved} approved after review
          </li>
        )}
        {leftOut > 0 && (
          <li className="flex items-center gap-2">
            <XIcon aria-hidden className="size-4 text-ink-600" />
            {leftOut} left out
          </li>
        )}
      </ul>
    </section>
  );
}
