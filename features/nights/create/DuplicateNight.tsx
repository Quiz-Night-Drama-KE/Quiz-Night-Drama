"use client";

import { useRouter } from "next/navigation";
import { createContext, useContext, useState, type ReactNode } from "react";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialogs/dialog";
import { dateForCopy } from "@/lib/nights/dates";
import type { VenueOption } from "@/lib/venues/options";
import { duplicateNight } from "../duplicateAction";
import type { Night } from "../queries";
import { NightDetailsForm } from "./NightDetailsForm";

type DuplicateSource = Pick<Night, "id" | "title" | "venue" | "night_date">;
const DuplicateContext = createContext<((night: DuplicateSource) => void) | null>(null);

export function copyTitle(title: string): string {
  return `Copy of ${title.trim() || "quiz night"}`;
}

export function useDuplicateNight() {
  return useContext(DuplicateContext);
}

export function DuplicateNightProvider({ venues, children }: Readonly<{ venues: VenueOption[]; children: ReactNode }>) {
  const router = useRouter();
  const [source, setSource] = useState<DuplicateSource | null>(null);
  const [formKey, setFormKey] = useState(0);
  const open = (night: DuplicateSource) => {
    setFormKey((key) => key + 1);
    setSource(night);
  };
  const date = dateForCopy(source?.night_date ?? null);
  return (
    <DuplicateContext.Provider value={open}>
      {children}
      <Dialog open={!!source} onOpenChange={(isOpen) => !isOpen && setSource(null)}>
        <DialogContent>
          <DialogTitle>Duplicate “{source?.title}”</DialogTitle>
          <DialogDescription>A new night with the same rounds and questions. Choose where and when.</DialogDescription>
          {source && (
            <NightDetailsForm
              key={formKey}
              action={duplicateNight.bind(null, source.id)}
              venues={venues}
              initialValues={{ venue: source.venue ?? "", night_date: date, title: copyTitle(source.title) }}
              takenSlot={source.venue ? { venue: source.venue, night_date: source.night_date, message: `“${source.title}” is already at ${source.venue} on this date. Pick another date.` } : undefined}
              submitLabel="Duplicate night"
              pendingLabel="Copying…"
              onSaved={(result) => {
                setSource(null);
                if (result.nightId) router.push(`/nights/${result.nightId}`);
              }}
            />
          )}
        </DialogContent>
      </Dialog>
    </DuplicateContext.Provider>
  );
}
