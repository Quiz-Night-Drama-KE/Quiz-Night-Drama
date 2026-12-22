"use client";

import { useState } from "react";
import { PlusIcon } from "@/components/icons";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialogs/dialog";
import { AddRoundForm } from "./AddRoundForm";

type AddRoundDialogProps = {
  nightId: string;
  roundCount: number;
  topics: string[];
  /** Topics the night's rounds already use. */
  usedTopics?: string[];
  /** "slot": a dashed full-width row where the next round will go, at the end of the list. */
  appearance?: "button" | "slot";
};

/** An "Add round" button, or the slot after the last round, that opens the form in a dialog (a bottom sheet on phones). */
export function AddRoundDialog({ nightId, roundCount, topics, usedTopics = [], appearance = "button" }: Readonly<AddRoundDialogProps>) {
  const [isOpen, setIsOpen] = useState(false);
  // A new key each time it opens gives the form fresh values and no old errors.
  const [formKey, setFormKey] = useState(0);
  const open = () => {
    setFormKey((key) => key + 1);
    setIsOpen(true);
  };
  return (
    <>
      {appearance === "slot" ? (
        <button
          type="button"
          onClick={open}
          className="flex min-h-14 w-full cursor-pointer items-center justify-center gap-2 rounded-md border-[1.5px] border-dashed border-ink-400 bg-ink-50 font-bold text-indigo-700 transition-colors hover:border-indigo-700 hover:bg-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-(--color-focus-ring)"
        >
          <PlusIcon aria-hidden className="size-5" />
          Add round {roundCount + 1}
        </button>
      ) : (
        <Button size="sm" variant={roundCount ? "outline" : "default"} onClick={open}>
          <PlusIcon aria-hidden />
          Add round
        </Button>
      )}
      <Dialog open={isOpen} onOpenChange={setIsOpen}>
        <DialogContent className="min-[860px]:w-[min(560px,calc(100vw-1.5rem))]">
          <DialogTitle>{roundCount ? `Add round ${roundCount + 1}` : "Add your first round"}</DialogTitle>
          <DialogDescription className="-mt-2 text-ink-600">Pick a topic and how many questions it needs. You can add questions by hand or with AI next.</DialogDescription>
          <AddRoundForm key={formKey} nightId={nightId} topics={topics} usedTopics={usedTopics} onSaved={() => setIsOpen(false)} />
        </DialogContent>
      </Dialog>
    </>
  );
}
