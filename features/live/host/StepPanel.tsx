"use client";

import { ChevronDownIcon, MonitorIcon } from "@/components/icons";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/layout/collapsible";
import { StepActions } from "./StepActions";

type StepPanelProps = {
  label: string;
  onScreen: string;
  children: React.ReactNode;
  status?: React.ReactNode;
  action: React.ReactNode;
  details?: { label: string; content: React.ReactNode; defaultOpen?: boolean };
};

export function StepPanel({ label, onScreen, children, status, action, details }: Readonly<StepPanelProps>) {
  return (
    <section aria-label={label} className="grid grid-cols-[minmax(0,1fr)] gap-4 rounded-xl surface-ink p-4 max-[859px]:overflow-clip min-[860px]:p-5">
      <p className="flex items-center gap-2 text-sm text-ink-600">
        <MonitorIcon aria-hidden className="size-4 shrink-0" />
        <span>
          On the venue screen: <b className="text-ink-900">{onScreen}</b>
        </span>
      </p>
      {children}
      {details && (
        <Collapsible defaultOpen={details.defaultOpen} className="group/details grid grid-cols-[minmax(0,1fr)] gap-2">
          <CollapsibleTrigger className="flex w-fit cursor-pointer items-center gap-1.5 rounded-md py-1 text-sm font-bold text-ink-700 outline-none hover:text-ink-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-(--color-focus-ring)">
            {details.label}
            <ChevronDownIcon aria-hidden className="size-4 transition-transform group-data-open/details:rotate-180" />
          </CollapsibleTrigger>
          <CollapsibleContent>{details.content}</CollapsibleContent>
        </Collapsible>
      )}
      <StepActions>
        {status && <div className="min-w-0 flex-1 text-sm text-ink-600 max-[480px]:basis-full">{status}</div>}
        {action}
      </StepActions>
    </section>
  );
}
