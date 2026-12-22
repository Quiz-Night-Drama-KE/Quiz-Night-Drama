"use client";

import { useState } from "react";
import { LibraryIcon } from "@/components/icons";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialogs/dialog";
import { BankPicker, type BankPickerProps } from "./BankPicker";

/** "Pick from your questions": fill a round from earlier quizzes, by hand or by shuffle, without AI. */
export function BankDialog(
  props: Readonly<BankPickerProps & { disabled?: boolean; renderTrigger?: (open: () => void) => React.ReactNode }>,
) {
  const [isOpen, setIsOpen] = useState(false);
  const [openCount, setOpenCount] = useState(0);
  const open = () => {
    setOpenCount((count) => count + 1);
    setIsOpen(true);
  };
  const { renderTrigger, ...pickerProps } = props;
  return (
    <>
      {renderTrigger ? (
        renderTrigger(open)
      ) : (
        <Button size="sm" disabled={props.disabled} onClick={open}>
          <LibraryIcon aria-hidden />
          Pick from your questions
        </Button>
      )}
      <Dialog open={isOpen} onOpenChange={setIsOpen}>
        <DialogContent className="min-[860px]:w-[min(760px,calc(100vw-1.5rem))]">
          <DialogTitle>Pick from your questions</DialogTitle>
          <DialogDescription className="-mt-2 text-ink-600">
            Your past questions that this venue hasn’t heard and this night doesn’t already ask.
          </DialogDescription>
          <BankPicker
            key={openCount}
            {...pickerProps}
            onDone={() => setIsOpen(false)}
          />
        </DialogContent>
      </Dialog>
    </>
  );
}
