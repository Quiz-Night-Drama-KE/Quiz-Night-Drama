"use client";

import { UsersIcon } from "@/components/icons";
import { cn } from "@/lib/utils";
import type { VenueView } from "../venueView/venue";
import { Finale } from "./Finale";
import { Podium } from "./Podium";
import { big } from "./venueStyles";
import { VenueTeamChips } from "./VenueTeamChips";
import { pluralSuffix } from "@/lib/format/plural";

const BREAK_TEAM_LIMIT = 24;

export function BreakScreen({ view }: Readonly<{ view: VenueView }>) {
  if (view.reveal) {
    return <Finale view={view} />;
  }
  const teamCount = view.teams.length;
  return (
    <div className="grid justify-items-center gap-[clamp(1.25rem,min(3vw,4.8vh),2.5rem)] text-center">
      <div className="grid justify-items-center gap-[clamp(0.5rem,1.5vh,1rem)]">
        <h1 className={cn(big, "text-[clamp(2.6rem,min(6vw,9.6vh),5.5rem)]")}>The break</h1>
        <p className="w-fit rounded-pill bg-pink-500 px-5 py-1.5 font-display text-[clamp(1.1rem,min(2vw,3.2vh),1.8rem)] font-extrabold text-ink-900">
          Winners announced after the break
        </p>
        <p className="text-[clamp(1rem,min(1.6vw,2.56vh),1.4rem)] text-(--color-screen-muted)">Grab a drink, we’ll be right back.</p>
      </div>
      <Podium />
      {teamCount > 0 && (
        <div className="grid w-fit max-w-5xl justify-items-center gap-2.5 rounded-lg bg-(--color-screen-surface) px-5 py-4">
          <p className="flex items-center gap-2 font-bold">
            <UsersIcon aria-hidden className="size-5" />
            {teamCount} team{pluralSuffix(teamCount)} played tonight
          </p>
          <VenueTeamChips teams={view.teams} limit={BREAK_TEAM_LIMIT} className="justify-center" />
        </div>
      )}
    </div>
  );
}
