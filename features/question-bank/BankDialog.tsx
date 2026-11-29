"use client";

import Link from "next/link";
import { useState } from "react";
import { LibraryIcon } from "@/components/icons";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { BankPicker, type BankPickerProps } from "./BankPicker";

/** "Pick from your questions": fill a round from earlier quizzes, by hand or by shuffle, without AI. */
export function BankDialog(
  props: Readonly<BankPickerProps & { disabled?: boolean }>,
) {
  const [isOpen, setIsOpen] = useState(false);
  const [openCount, setOpenCount] = useState(0);
  return (
    <>
      <Button
        size="sm"
        disabled={props.disabled}
        onClick={() => {
          setOpenCount((count) => count + 1);
          setIsOpen(true);
        }}
      >
        <LibraryIcon aria-hidden />
        Pick from your questions
      </Button>
      <Dialog open={isOpen} onOpenChange={setIsOpen}>
        <DialogContent className="min-[860px]:w-[min(760px,calc(100vw-1.5rem))]">
          <DialogTitle>Pick from your questions</DialogTitle>
          <DialogDescription className="-mt-2 text-ink-600">
            Your past questions not yet asked at this venue. Room for {props.room} more.{" "}
            <Link href="/questions" className="font-bold text-link underline underline-offset-3">
              Edit or archive questions
            </Link>
          </DialogDescription>
          <BankPicker
            key={openCount}
            {...props}
            onDone={() => setIsOpen(false)}
          />
        </DialogContent>
      </Dialog>
    </>
  );
}
