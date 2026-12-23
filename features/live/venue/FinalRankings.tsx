"use client";

import { useEffect, useState } from "react";
import { cn } from "@/lib/utils";
import { usePrefersReducedMotion } from "../results/usePrefersReducedMotion";
import type { VenueRankingRow, VenueRankings } from "../venueView/venue";
import { big, eyebrow } from "./venueStyles";

/** How long the totals take to count up from zero. */
export const TALLY_MS = 1500;
const TALLY_STEPS = 30;

/** Rows that still read comfortably at full size; past it the board tightens, and past two of it, splits in two. */
const ROOMY_ROWS = 10;

/** A number counting up from 0 to `value` over TALLY_MS; straight to the value with reduced motion. */
function useTally(value: number): number {
  const isReduced = usePrefersReducedMotion();
  const [step, setStep] = useState(0);
  useEffect(() => {
    if (isReduced) return;
    const timer = setInterval(() => setStep((current) => (current >= TALLY_STEPS ? current : current + 1)), TALLY_MS / TALLY_STEPS);
    return () => clearInterval(timer);
  }, [isReduced]);
  return isReduced ? value : Math.round((value * Math.min(step, TALLY_STEPS)) / TALLY_STEPS);
}

function Total({ value }: Readonly<{ value: number }>) {
  const shown = useTally(value);
  return (
    <>
      <span aria-hidden>{shown}</span>
      <span className="sr-only">{value}</span>
    </>
  );
}

function RankingTable({ rankings, rows, isCompact }: Readonly<{ rankings: VenueRankings; rows: VenueRankingRow[]; isCompact: boolean }>) {
  const cell = isCompact ? "px-2 py-[clamp(0.1rem,0.5vh,0.3rem)]" : "px-3 py-[clamp(0.25rem,1vh,0.6rem)]";
  return (
    <table className={cn("w-full border-separate border-spacing-0 tabular-nums", isCompact ? "text-[clamp(0.85rem,min(1.2vw,2vh),1.15rem)]" : "text-[clamp(1rem,min(1.6vw,2.6vh),1.5rem)]")}>
      <thead>
        <tr className="text-(--color-screen-muted)">
          <th scope="col" className={cn(cell, "text-left font-semibold")}>
            <span className="sr-only">Rank</span>
          </th>
          <th scope="col" className={cn(cell, "text-left font-semibold")}>
            Team
          </th>
          {rankings.rounds.map((round) => (
            <th key={round.number} scope="col" title={round.topic} className={cn(cell, "text-right font-semibold")}>
              R{round.number + 1}
            </th>
          ))}
          <th scope="col" className={cn(cell, "text-right font-display font-extrabold text-(--color-screen-fg)")}>
            Total
          </th>
        </tr>
      </thead>
      <tbody>
        {rows.map((row) => (
          <tr key={`${row.rank}:${row.name}`} className={cn(row.rank === 1 && "bg-pink-500 text-indigo-700")}>
            <td className={cn(cell, "w-[2.5em] rounded-l-md text-left font-display font-extrabold")}>{row.rank}</td>
            <th scope="row" className={cn(cell, "max-w-[18ch] truncate text-left font-bold")}>
              {row.name}
            </th>
            {row.roundScores.map((score, index) => (
              <td key={rankings.rounds[index].number} className={cn(cell, "text-right")}>
                {score}
              </td>
            ))}
            <td className={cn(cell, "rounded-r-md text-right font-display font-extrabold")}>
              <Total value={row.total} />
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

/** The night's final rankings: every team in order, its score per round and the total, which counts up. */
export function FinalRankings({ rankings }: Readonly<{ rankings: VenueRankings }>) {
  const { rows } = rankings;
  const isSplit = rows.length > ROOMY_ROWS * 2;
  const isCompact = rows.length > ROOMY_ROWS;
  const half = Math.ceil(rows.length / 2);
  const columns = isSplit ? [rows.slice(0, half), rows.slice(half)] : [rows];
  return (
    <div className="mx-auto grid w-full max-w-350 gap-[clamp(0.75rem,2.5vh,1.5rem)] motion-safe:animate-in motion-safe:fade-in-0 motion-safe:duration-700">
      <div className="grid justify-items-center gap-1 text-center">
        <p className={eyebrow}>Every round, added up</p>
        <h1 className={cn(big, "text-[clamp(1.8rem,min(3.6vw,5.76vh),3.4rem)]")}>Final rankings</h1>
      </div>
      <div className={cn("grid items-start gap-x-8", isSplit && "grid-cols-2")}>
        {columns.map((columnRows) => (
          <RankingTable key={columnRows[0]?.name ?? "empty"} rankings={rankings} rows={columnRows} isCompact={isCompact} />
        ))}
      </div>
    </div>
  );
}
