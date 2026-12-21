"use client";

import { useEffect, useState } from "react";
import { TrophyTileIcon } from "@/components/icons";
import type { PodiumPlace } from "@/lib/live/scoring";
import { cn } from "@/lib/utils";
import type { VenueView } from "../venueView/venue";
import { big, eyebrow, plural } from "./venueStyles";

/** How long the drum roll lasts before a podium place is shown. */
export const DRUM_ROLL_MS = 2500;

/** Soft shapes drifting behind the break screen. Still when the viewer prefers reduced motion. */
function Backdrop() {
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 -z-10 overflow-hidden">
      <span className="absolute -top-[10%] -left-[5%] size-[38vmin] rounded-full bg-pink-500/25 blur-3xl motion-safe:animate-pulse motion-safe:[animation-duration:5s]" />
      <span className="absolute top-[30%] -right-[8%] size-[44vmin] rounded-full bg-indigo-700/15 blur-3xl motion-safe:animate-pulse motion-safe:[animation-delay:1.5s] motion-safe:[animation-duration:7s]" />
      <span className="absolute -bottom-[12%] left-[30%] size-[34vmin] rounded-full bg-mint-400/25 blur-3xl motion-safe:animate-pulse motion-safe:[animation-delay:3s] motion-safe:[animation-duration:6s]" />
    </div>
  );
}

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

/** The venue screen between the last round and the winners: the break, then the podium reveal. */
export function BreakScreen({ view }: Readonly<{ view: VenueView }>) {
  return (
    <div className="relative isolate grid min-h-[50vh] place-items-center">
      <Backdrop />
      {view.reveal ? (
        <PlaceReveal key={view.reveal.place} place={view.reveal} />
      ) : (
        <div className="grid justify-items-center gap-4 text-center">
          <p className={eyebrow}>{view.title}</p>
          <h1 className={cn(big, "text-[clamp(2.4rem,min(5.5vw,8.8vh),5rem)]")}>The break</h1>
          <p className="max-w-[24ch] font-display text-[clamp(1.4rem,min(2.8vw,4.48vh),2.6rem)] font-bold">Winners announced after the break</p>
          <p className="text-[clamp(1rem,min(1.6vw,2.56vh),1.4rem)] text-(--color-screen-muted)">
            {view.teams.length} team{plural(view.teams.length)} played tonight. Grab a drink, we’ll be right back.
          </p>
        </div>
      )}
    </div>
  );
}
