"use client";

import { useEffect, useState } from "react";
import { TrophyTileIcon, UsersIcon } from "@/components/icons";
import type { PodiumPlace } from "@/lib/live/scoring";
import { cn } from "@/lib/utils";
import type { VenueView } from "../venueView/venue";
import { big, eyebrow, plural } from "./venueStyles";
import { VenueTeamChips } from "./VenueTeamChips";

/** How long the drum roll lasts before a podium place is shown. */
export const DRUM_ROLL_MS = 2500;

/** One podium place, after a short drum roll. */
function PlaceReveal({ place }: Readonly<{ place: PodiumPlace }>) {
  const [isRevealed, setIsRevealed] = useState(false);
  useEffect(() => {
    const timer = setTimeout(() => setIsRevealed(true), DRUM_ROLL_MS);
    return () => clearTimeout(timer);
  }, []);
  const isWinner = place.place === 1;
  return (
    <div className="grid justify-items-center gap-4 text-center">
      <p className={eyebrow}>{isWinner ? "And the winner is…" : `In ${place.place === 2 ? "second" : "third"} place…`}</p>
      {isRevealed ? (
        <div className="grid justify-items-center gap-3 motion-safe:animate-in motion-safe:zoom-in-90 motion-safe:fade-in motion-safe:duration-500">
          {isWinner && <TrophyTileIcon aria-hidden className="size-[clamp(3rem,min(7vw,11.2vh),6rem)] text-pink-500" />}
          <p className="rounded-pill bg-pink-500 px-5 py-1 font-display text-[clamp(1rem,min(1.6vw,2.56vh),1.4rem)] font-extrabold text-indigo-700">{place.label}</p>
          <h1 className={cn(big, "text-[clamp(2.4rem,min(6vw,9.6vh),5.5rem)]")}>{place.teams.join(" & ")}</h1>
          <p className="text-[clamp(1.1rem,min(2vw,3.2vh),1.8rem)] text-(--color-screen-muted) tabular-nums">
            {place.score} point{plural(place.score)}
            {place.teams.length > 1 && ", tied"}
            {place.isAheadOnTime && ", won on time"}
          </p>
        </div>
      ) : (
        <p role="status" className={cn(big, "text-[clamp(2.4rem,min(6vw,9.6vh),5.5rem)] motion-safe:animate-bounce")}>
          Drum roll…
        </p>
      )}
    </div>
  );
}

/** Teams shown at the break before a count of the rest, so the screen never scrolls. */
const BREAK_TEAM_LIMIT = 24;

/**
 * The venue screen between the last round and the winners, in the lobby's look: a chunky trophy card,
 * the promise of winners, and every team that played. Then the podium reveal, one place at a time.
 */
export function BreakScreen({ view }: Readonly<{ view: VenueView }>) {
  if (view.reveal) {
    return (
      <div className="grid min-h-[50vh] place-items-center">
        <PlaceReveal key={view.reveal.place} place={view.reveal} />
      </div>
    );
  }
  const teamCount = view.teams.length;
  return (
    <div className="grid items-center gap-[clamp(1.5rem,min(4vw,6.4vh),4rem)] min-[860px]:grid-cols-[auto_1fr]">
      <div
        aria-hidden
        className="grid size-[clamp(160px,min(24vw,38vh),300px)] place-items-center justify-self-center rounded-lg border-(length:--outline-width) border-(--color-outline) bg-white shadow-[0_var(--lift)_0_var(--pink-500)]"
      >
        <TrophyTileIcon className="size-1/2 text-pink-500 motion-safe:animate-bounce motion-safe:[animation-duration:2.4s]" />
      </div>
      <div className="grid gap-[clamp(1rem,2.5vh,1.75rem)] max-[859px]:justify-items-center max-[859px]:text-center">
        <h1 className={cn(big, "text-[clamp(2.4rem,min(5.5vw,8.8vh),5rem)]")}>The break</h1>
        <p className="w-fit rounded-pill bg-pink-500 px-5 py-1.5 font-display text-[clamp(1.1rem,min(2vw,3.2vh),1.8rem)] font-extrabold text-indigo-700">
          Winners announced after the break
        </p>
        <p className="text-[clamp(1rem,min(1.6vw,2.56vh),1.4rem)] text-(--color-screen-muted)">Grab a drink, we’ll be right back.</p>
        {teamCount > 0 && (
          <div className="grid gap-2 rounded-lg bg-(--color-screen-surface) px-4 py-3 max-[859px]:w-full">
            <p className="flex items-center gap-2 font-bold max-[859px]:justify-center">
              <UsersIcon aria-hidden className="size-5" />
              {teamCount} team{plural(teamCount)} played tonight
            </p>
            <VenueTeamChips teams={view.teams} limit={BREAK_TEAM_LIMIT} className="max-[859px]:justify-center" />
          </div>
        )}
      </div>
    </div>
  );
}
