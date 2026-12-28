"use client";

import { PlusIcon } from "@/components/icons";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialogs/dialog";
import type { VenueOption } from "@/lib/venues/options";
import { createNight } from "../actions";
import { NightDetailsForm } from "./NightDetailsForm";

export { type NightDetails, NightDetailsForm } from "./NightDetailsForm";

type NewNightDialogProps = {
  venues: VenueOption[];
  renderTrigger?: (open: () => void) => React.ReactNode;
};

export function NewNightDialog({ venues, renderTrigger }: Readonly<NewNightDialogProps>) {
  const [isOpen, setIsOpen] = useState(false);
  const [formKey, setFormKey] = useState(0);
  const open = () => {
    setFormKey((key) => key + 1);
    setIsOpen(true);
  };

  return (
    <>
      {renderTrigger ? (
        renderTrigger(open)
      ) : (
        <Button onClick={open}>
          <PlusIcon aria-hidden />
          New quiz night
        </Button>
      )}
      <Dialog open={isOpen} onOpenChange={setIsOpen}>
        <DialogContent>
          <DialogTitle>New quiz night</DialogTitle>
          <NightDetailsForm
            key={formKey}
            action={createNight}
            venues={venues}
            submitLabel="Create quiz night"
            pendingLabel="Creating…"
            onSaved={() => setIsOpen(false)}
          />
        </DialogContent>
      </Dialog>
    </>
  );
}
