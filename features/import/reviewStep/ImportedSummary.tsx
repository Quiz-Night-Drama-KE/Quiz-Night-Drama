"use client";

import { CircleCheckIcon } from "@/components/icons";
import { Button } from "@/components/ui/button";
import { DialogFooter, DialogTitle } from "@/components/ui/dialogs/dialog";
import type { ImportItem } from "@/lib/import/items";
import { LeftOutList } from "./ImportSummary";
import { plural } from "@/lib/format/plural";

/** After a successful import: what came over and where, with what didn't one click away. */
export function ImportedSummary({ title, importedCount, leftOut, onClose }: Readonly<{ title: string; importedCount: number; leftOut: ImportItem[]; onClose: () => void }>) {
  return (
    <>
      <section aria-label="Import result" className="grid gap-1.5">
        <CircleCheckIcon aria-hidden className="size-8 text-success" />
        <DialogTitle>{plural(importedCount, "question")} imported</DialogTitle>
        <p className="text-ink-700">
          Added to “{title}”. You’ll find it in your Library.
        </p>
      </section>
      <LeftOutList leftOut={leftOut} />
      <DialogFooter>
        <Button onClick={onClose}>Done</Button>
      </DialogFooter>
    </>
  );
}
