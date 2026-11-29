"use client";

import { CheckIcon } from "@/components/icons";
import { Button } from "@/components/ui/button";
import { DialogFooter, DialogTitle } from "@/components/ui/dialog";
import type { ImportItem } from "@/lib/import/items";
import { plural } from "./review";

/** What came over after a successful import, and every question that didn't, with why. */
export function ImportedSummary({ title, importedCount, leftOut, onClose }: Readonly<{ title: string; importedCount: number; leftOut: ImportItem[]; onClose: () => void }>) {
  return (
    <>
      <DialogTitle>Import complete</DialogTitle>
      <section aria-label="Import result" className="grid gap-3 rounded-lg border border-success/30 bg-success-bg/50 p-4">
        <p className="flex items-center gap-2 font-display text-lg leading-tight font-extrabold">
          <CheckIcon aria-hidden className="size-5 text-success" />
          {plural(importedCount, "question")} added to “{title}”
        </p>
        <p className="text-ink-700">You’ll find it in your Library.</p>
      </section>
      {leftOut.length > 0 && (
        <section aria-label="Left out" className="grid gap-2">
          <p className="font-bold">{plural(leftOut.length, "question")} left out</p>
          <ul className="grid max-h-60 gap-2 overflow-y-auto">
            {leftOut.map((candidate) => (
              <li key={candidate.index} className="rounded-md border border-ink-200 bg-ink-50 px-3 py-2 text-[0.92rem]">
                <p className="font-bold text-ink-900">{candidate.draft.text || "(No question text)"}</p>
                <p className="text-ink-700">{candidate.reason || "You chose to leave it out."}</p>
              </li>
            ))}
          </ul>
        </section>
      )}
      <DialogFooter>
        <Button onClick={onClose}>Done</Button>
      </DialogFooter>
    </>
  );
}
