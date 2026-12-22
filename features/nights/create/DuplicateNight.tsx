"use client";

import { useRouter } from "next/navigation";
import { createContext, useContext, useState, type ReactNode } from "react";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialogs/dialog";
import { dateForCopy } from "@/lib/nights/dates";
import { defaultNightTitle } from "@/lib/nights/title";
import type { VenueOption } from "@/lib/venues/options";
import { duplicateNight } from "../duplicateAction";
import type { Night } from "../queries";
import { NightDetailsForm } from "./NightDetailsForm";

/** Opens the Duplicate dialog for a night; null where the list offers no Duplicate. */
type DuplicateSource = Pick<Night, "id" | "title" | "venue" | "night_date">;
const DuplicateContext = createContext<((night: DuplicateSource) => void) | null>(null);

/** The night menu's way to start a copy. */
export function useDuplicateNight() {
  return useContext(DuplicateContext);
}

/**
 * One Duplicate dialog for a whole list of nights: the host picks the new night's venue, date and title
 * (the same venue and the next quiz date to start), then lands on the copy to adjust it.
 */
export function DuplicateNightProvider({ venues, children }: Readonly<{ venues: VenueOption[]; children: ReactNode }>) {
  const router = useRouter();
  const [source, setSource] = useState<DuplicateSource | null>(null);
  const [formKey, setFormKey] = useState(0);
  const open = (night: DuplicateSource) => {
    setFormKey((key) => key + 1);
    setSource(night);
  };
  // A copy is for another night: never suggest the original's own date.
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
              initialValues={{ venue: source.venue ?? "", night_date: date, title: defaultNightTitle(source.venue ?? "", date) }}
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
