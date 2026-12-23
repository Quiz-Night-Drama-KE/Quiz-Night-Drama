"use client";

import { ChevronDownIcon, UsersIcon } from "@/components/icons";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/layout/collapsible";
import { TeamCodeButton } from "./TeamCodeButton";
import { TeamLabel } from "./TeamLabel";
import type { HostGame } from "../queries";

/** Mid-game, folded into one quiet line: the teams, each with its code for a phone that died. */
export function TeamsFold({ teams }: Readonly<{ teams: HostGame["teams"] }>) {
  if (!teams.length) return null;
  return (
    <Collapsible className="group rounded-lg border border-ink-200 bg-white">
      <CollapsibleTrigger className="flex w-full cursor-pointer items-center gap-2 rounded-lg px-4 py-2.5 text-left text-sm text-ink-600 outline-none hover:bg-ink-50 focus-visible:outline-2 focus-visible:outline-(--color-focus-ring)">
        <UsersIcon aria-hidden className="size-4 shrink-0" />
        <span className="min-w-0 flex-1">
          <b className="text-ink-900">Teams ({teams.length})</b> and their codes for switching phones
        </span>
        <ChevronDownIcon aria-hidden className="size-4 shrink-0 transition-transform group-data-open:rotate-180" />
      </CollapsibleTrigger>
      <CollapsibleContent>
        <ul className="grid border-t border-ink-200 px-4 py-2">
          {teams.map((team) => (
            <li key={team.id} className="flex items-center justify-between gap-2 border-b border-ink-100 py-1.5 last:border-b-0">
              <TeamLabel team={team} />
              <TeamCodeButton teamId={team.id} teamName={team.name} />
            </li>
          ))}
        </ul>
      </CollapsibleContent>
    </Collapsible>
  );
}
