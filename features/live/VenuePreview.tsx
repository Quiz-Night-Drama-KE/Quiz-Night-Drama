"use client";

import { useEffect, useState } from "react";
import { ChevronDownIcon } from "@/components/icons";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";

export const PREVIEW_OPEN_KEY = "quiz-night:venue-preview-open";

/** A small live view of the venue screen, so the host sees what the room sees. Closed until opened, and remembered. */
export function VenuePreview() {
  const [isOpen, setIsOpen] = useState(false);

  useEffect(() => {
    try {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setIsOpen(localStorage.getItem(PREVIEW_OPEN_KEY) === "1");
    } catch {
      // Storage can be unavailable; the preview just stays closed.
    }
  }, []);

  const change = (open: boolean) => {
    setIsOpen(open);
    try {
      localStorage.setItem(PREVIEW_OPEN_KEY, open ? "1" : "0");
    } catch {
      // Not remembered, but still switched for this session.
    }
  };

  return (
    <Collapsible open={isOpen} onOpenChange={change} className="grid gap-2 rounded-lg border border-ink-200 bg-white p-3">
      <CollapsibleTrigger className="flex items-center justify-between gap-2 text-left font-bold">
        Venue screen preview
        <ChevronDownIcon aria-hidden className={isOpen ? "size-4 rotate-180" : "size-4"} />
      </CollapsibleTrigger>
      <CollapsibleContent>
        <div className="relative aspect-video w-full max-w-xl overflow-hidden rounded-md border border-ink-200 bg-ink-100">
          <iframe title="Venue screen preview" src="/screen" tabIndex={-1} className="pointer-events-none absolute top-0 left-0 h-[400%] w-[400%] origin-top-left scale-25 border-0" />
        </div>
      </CollapsibleContent>
    </Collapsible>
  );
}
