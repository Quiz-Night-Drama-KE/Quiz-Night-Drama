"use client";

import { ChevronDownIcon, MonitorIcon } from "@/components/icons";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/layout/collapsible";
import { StepActions } from "./StepActions";

type StepPanelProps = {
  /** The section's accessible name, such as "Current question". */
  label: string;
  /** What the room sees right now, in a few words: the host's check without looking at the TV. */
  onScreen: string;
  children: React.ReactNode;
  /** What the host is waiting on, beside the button. */
  status?: React.ReactNode;
  /** The one thing to do next. */
  action: React.ReactNode;
  /** Corrections and extra detail, folded away until needed. */
  details?: { label: string; content: React.ReactNode; defaultOpen?: boolean };
};

/**
 * Every live step has the same shape: what the venue screen shows, the one thing the host needs to read,
 * optional details folded away, then a status line and one main button in the same place each time.
 */
export function StepPanel({ label, onScreen, children, status, action, details }: Readonly<StepPanelProps>) {
  return (
    <section aria-label={label} className="grid gap-4 rounded-lg border border-ink-200 bg-white p-4 min-[860px]:p-5">
      <p className="flex items-center gap-2 text-sm text-ink-600">
        <MonitorIcon aria-hidden className="size-4 shrink-0" />
        <span>
          On the venue screen: <b className="text-ink-900">{onScreen}</b>
        </span>
      </p>
      {children}
      {details && (
        <Collapsible defaultOpen={details.defaultOpen} className="group/details grid gap-2">
          <CollapsibleTrigger className="flex w-fit cursor-pointer items-center gap-1.5 rounded-md py-1 text-sm font-bold text-ink-700 outline-none hover:text-ink-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-(--color-focus-ring)">
            {details.label}
            <ChevronDownIcon aria-hidden className="size-4 transition-transform group-data-open/details:rotate-180" />
          </CollapsibleTrigger>
          <CollapsibleContent>{details.content}</CollapsibleContent>
        </Collapsible>
      )}
      <StepActions>
        {status && <div className="min-w-0 flex-1 text-sm text-ink-600">{status}</div>}
        {action}
      </StepActions>
    </section>
  );
}
