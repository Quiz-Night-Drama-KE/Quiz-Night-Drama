"use client";

import { Button } from "@/components/ui/button";
import { DialogDescription, DialogFooter, DialogTitle } from "@/components/ui/dialogs/dialog";

/** Shown when no question is left to decide. */
export function ReviewEmpty({ hasReviewed, onDone }: Readonly<{ hasReviewed: boolean; onDone: () => void }>) {
  return (
    <>
      <DialogTitle>{hasReviewed ? "All reviewed" : "Review questions"}</DialogTitle>
      {/* Opened right after AI filled a round, the window can arrive a moment before the new questions do. */}
      <DialogDescription>{hasReviewed ? "Every question has been approved or left out." : "Loading the new questions…"}</DialogDescription>
      <DialogFooter>
        <Button onClick={onDone}>Done</Button>
      </DialogFooter>
    </>
  );
}
