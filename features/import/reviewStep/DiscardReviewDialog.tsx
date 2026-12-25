"use client";

import { useRef } from "react";
import { AlertDialog } from "@base-ui/react/alert-dialog";
import { Button } from "@/components/ui/button";
import { plural } from "@/lib/format/plural";

type DiscardReviewDialogProps = {
  /** What's about to change, e.g. "Change the Answer column?"; null keeps the dialog closed. */
  title: string | null;
  workCount: number;
  onConfirm: () => void;
  onCancel: () => void;
};

/** Asks before a column or sheet change re-reads the file and drops the host's review decisions and edits. */
export function DiscardReviewDialog({ title, workCount, onConfirm, onCancel }: Readonly<DiscardReviewDialogProps>) {
  const cancelRef = useRef<HTMLButtonElement>(null);
  return (
    <AlertDialog.Root open={title !== null} onOpenChange={(open) => !open && onCancel()}>
      <AlertDialog.Portal>
        <AlertDialog.Backdrop className="fixed inset-0 z-50 bg-ink-900/40" />
        <AlertDialog.Popup
          initialFocus={cancelRef}
          className="fixed top-1/2 left-1/2 z-50 grid w-[min(460px,calc(100vw-1.5rem))] -translate-x-1/2 -translate-y-1/2 gap-4 rounded-lg bg-white p-6 text-ink-900 shadow-overlay outline-none"
        >
          <AlertDialog.Title className="font-display text-2xl leading-tight font-extrabold">{title}</AlertDialog.Title>
          <AlertDialog.Description className="text-ink-600">
            The questions will be read again from the file, so your review of {plural(workCount, "question")} (what you kept or left out, and any answers you edited) will be lost. You can’t undo this.
          </AlertDialog.Description>
          <div className="flex flex-col-reverse gap-2 border-t border-ink-200 pt-3 min-[460px]:flex-row min-[460px]:justify-end [&>*]:w-full min-[460px]:[&>*]:w-auto">
            <AlertDialog.Close render={<Button ref={cancelRef} variant="outline" />}>Keep my review</AlertDialog.Close>
            <Button variant="destructive-solid" onClick={onConfirm}>
              Change and start over
            </Button>
          </div>
        </AlertDialog.Popup>
      </AlertDialog.Portal>
    </AlertDialog.Root>
  );
}
