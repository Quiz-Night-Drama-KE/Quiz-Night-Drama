"use client";

import { useEffect, useState } from "react";
import type { PodiumPlace } from "@/lib/live/scoring";
import type { VenueView } from "../venueView/venue";
import { FinalRankings } from "./FinalRankings";
import { DRUM_ROLL_MS, PlaceReveal } from "./PlaceReveal";
import { Podium } from "./Podium";

export const RANKINGS_DELAY_MS = 9000;

function useAfter(ms: number | null): boolean {
  const [isDone, setIsDone] = useState(false);
  useEffect(() => {
    if (ms === null) return;
    const timer = setTimeout(() => setIsDone(true), ms);
    return () => clearTimeout(timer);
  }, [ms]);
  return isDone;
}

function RevealStep({ latest, revealed, rankings }: Readonly<{ latest: PodiumPlace; revealed: PodiumPlace[]; rankings: VenueView["rankings"] }>) {
  const rollMs = DRUM_ROLL_MS[latest.place];
  const isRollOver = useAfter(rollMs || null);
  const isRevealed = rollMs === 0 || isRollOver;
  const hasRankings = latest.place === 1 && rankings !== null && rankings.rows.length > 0;
  const showRankings = useAfter(hasRankings ? DRUM_ROLL_MS[1] + RANKINGS_DELAY_MS : null);
  if (showRankings && rankings) return <FinalRankings rankings={rankings} />;
  const onPodium = isRevealed ? revealed : revealed.filter((place) => place.place !== latest.place);
  return (
    <div className="grid min-h-[min(70vh,47rem)] content-between justify-items-center gap-[clamp(1rem,3vh,2rem)]">
      <div className="grid min-h-[min(45vh,30rem)] place-items-center">
        <PlaceReveal place={latest} isRevealed={isRevealed} />
      </div>
      <Podium revealed={onPodium} pending={isRevealed ? null : latest.place} isEntering={latest.place === 3} />
    </div>
  );
}

export function Finale({ view }: Readonly<{ view: VenueView }>) {
  const latest = view.reveal;
  if (!latest) return null;
  const revealed = view.revealed.length ? view.revealed : [latest];
  return <RevealStep key={latest.place} latest={latest} revealed={revealed} rankings={view.rankings} />;
}
