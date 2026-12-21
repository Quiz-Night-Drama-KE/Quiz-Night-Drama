"use client";

import { useState } from "react";
import { PlusIcon } from "@/components/icons";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialogs/dialog";
import { AddRoundForm } from "./AddRoundForm";

type AddRoundDialogProps = { nightId: string; roundCount: number; topics: string[] };

/** An "Add round" button that opens the form in a dialog (a bottom sheet on phones). */
export function AddRoundDialog({ nightId, roundCount, topics }: Readonly<AddRoundDialogProps>) {
  const [isOpen, setIsOpen] = useState(false);
  // A new key each time it opens gives the form fresh values and no old errors.
  const [formKey, setFormKey] = useState(0);
  return (
    <>
      <Button
        size="sm"
        variant={roundCount ? "outline" : "default"}
        onClick={() => {
          setFormKey((key) => key + 1);
          setIsOpen(true);
        }}
      >
        <PlusIcon aria-hidden />
        Add round
      </Button>
      <Dialog open={isOpen} onOpenChange={setIsOpen}>
        <DialogContent className="min-[860px]:w-[min(560px,calc(100vw-1.5rem))]">
          <DialogTitle>{roundCount ? `Add round ${roundCount + 1}` : "Add your first round"}</DialogTitle>
          <DialogDescription className="-mt-2 text-ink-600">Pick a topic and how many questions it needs. You can add questions by hand or with AI next.</DialogDescription>
          <AddRoundForm key={formKey} nightId={nightId} topics={topics} onSaved={() => setIsOpen(false)} />
        </DialogContent>
      </Dialog>
    </>
  );
}
