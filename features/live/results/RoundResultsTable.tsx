"use client";

import { useEffect, useState } from "react";
import type { RoundResults } from "@/lib/live/scoring";
import { TeamAvatar } from "@/components/brand/TeamAvatar";
import { cn } from "@/lib/utils";
import { ResultMark } from "./ResultMark";
import { usePrefersReducedMotion } from "./usePrefersReducedMotion";

export const SCREEN_PAGE_SIZE = 8;
export const SCREEN_PAGE_MS = 8000;

const MEDALS: Record<number, string> = {
  1: "bg-butter-400 text-indigo-800 shadow-[0_0_0_3px_var(--color-screen-bg),0_0_0_5px_var(--butter-400)]",
  2: "bg-cyan-500 text-indigo-800",
  3: "bg-pink-500 text-ink-900",
};

type RoundResultsTableProps = {
  results: RoundResults;
  variant?: "screen" | "host";
};

export function RoundResultsTable({ results, variant = "host" }: Readonly<RoundResultsTableProps>) {
  const isScreen = variant === "screen";
  const prefersReducedMotion = usePrefersReducedMotion();
  const pageCount = isScreen ? Math.max(1, Math.ceil(results.rows.length / SCREEN_PAGE_SIZE)) : 1;
  const isPaging = pageCount > 1 && !prefersReducedMotion;
  const [page, setPage] = useState(0);

  useEffect(() => {
    if (!isPaging) return;
    const timer = setInterval(() => setPage((current) => (current + 1) % pageCount), SCREEN_PAGE_MS);
    return () => clearInterval(timer);
  }, [isPaging, pageCount]);

  const currentPage = Math.min(page, pageCount - 1);
  const rows = isPaging ? results.rows.slice(currentPage * SCREEN_PAGE_SIZE, (currentPage + 1) * SCREEN_PAGE_SIZE) : results.rows;
  const showTotal = !results.isFinalRound;
  const questionNumbers = Array.from({ length: results.questionCount }, (_, index) => index + 1);

  const cell = isScreen ? "px-[clamp(0.4rem,min(0.8vw,1.28vh),0.9rem)] py-[clamp(0.35rem,1vh,0.7rem)]" : "px-2 py-1.5";
  const head = cn(cell, "font-semibold", isScreen ? "text-[clamp(0.85rem,min(1.2vw,1.92vh),1.1rem)]" : "text-xs");

  return (
    <div
      className={cn(
        "grid grid-cols-[minmax(0,1fr)] gap-3",
        isScreen
          ? "[--result-muted:var(--color-screen-muted)] [--result-line:var(--color-screen-line)]"
          : "[--result-muted:var(--color-ink-600)] [--result-line:var(--color-ink-100)]",
      )}
    >
      <div
        {...(isScreen ? {} : { role: "region", "aria-label": `Round ${results.roundNumber + 1} scores` })}
        className={cn(!isScreen && "relative overflow-x-auto overscroll-x-contain rounded-sm focus-visible:outline-2 focus-visible:outline-(--color-focus-ring)", !isPaging && pageCount > 1 && "max-h-[60vh] overflow-y-auto rounded-lg")}
        tabIndex={!isScreen || (!isPaging && pageCount > 1) ? 0 : undefined}
      >
        <table className={cn("w-full border-collapse tabular-nums", isScreen ? "text-[clamp(1.05rem,min(1.9vw,3.04vh),1.75rem)]" : "text-sm")}>
          <caption className="sr-only">
            Round {results.roundNumber + 1} results{results.topic && `: ${results.topic}`}, ranked by this round’s score
            {isPaging && `, page ${currentPage + 1} of ${pageCount}`}
          </caption>
          <thead className="text-(--result-muted)">
            <tr className="border-b-2 border-(--result-line)">
              <th scope="col" className={cn(head, "text-left")}>
                Rank
              </th>
              <th scope="col" className={cn(head, "w-full text-left")}>
                Team
              </th>
              {questionNumbers.map((number) => (
                <th key={number} scope="col" className={cn(head, "text-center")}>
                  <abbr title={`Question ${number}`} className="no-underline">
                    Q{number}
                  </abbr>
                </th>
              ))}
              <th scope="col" className={cn(head, "text-right whitespace-nowrap")}>
                Round
              </th>
              {showTotal && (
                <th scope="col" className={cn(head, "text-right")}>
                  Total
                </th>
              )}
            </tr>
          </thead>
          <tbody>
            {rows.map((row, index) => (
              <tr
                key={`${currentPage}:${row.teamId}`}
                style={isScreen ? { animationDelay: `${(rows.length - 1 - index) * 110}ms` } : undefined}
                className={cn(
                  "border-b border-(--result-line)",
                  isScreen && "motion-safe:animate-in motion-safe:fade-in-0 motion-safe:slide-in-from-bottom-3 motion-safe:fill-mode-both motion-safe:duration-500",
                  isScreen && row.rank === 1 && "bg-butter-400/15",
                )}
              >
                <td className={cn(cell, "font-display font-extrabold")}>
                  {isScreen ? (
                    <span
                      className={cn(
                        "inline-grid size-[clamp(2rem,min(3vw,4.8vh),2.8rem)] place-items-center rounded-full",
                        MEDALS[row.rank] ?? "text-(--result-muted)",
                      )}
                    >
                      {row.rank}
                    </span>
                  ) : (
                    row.rank
                  )}
                </td>
                <th scope="row" className={cn(cell, "max-w-0 text-left font-semibold", !isScreen && "min-w-28")}>
                  {isScreen ? (
                    <span className="flex min-w-0 items-center gap-[0.5em]">
                      <TeamAvatar avatar={row.avatar} colour={row.colour} className="size-[1.8em] shrink-0" />
                      <span className={cn("truncate", row.rank === 1 && "font-display font-extrabold")}>{row.name}</span>
                    </span>
                  ) : (
                    <span className="block truncate">{row.name}</span>
                  )}
                </th>
                {row.results.map((result, index) => (
                  <td key={index} className={cn(cell, "text-center")}>
                    <ResultMark result={result} isScreen={isScreen} />
                  </td>
                ))}
                <td className={cn(cell, "text-right font-display font-extrabold")}>
                  {isScreen ? (
                    <span className="inline-block min-w-[2em] rounded-pill bg-indigo-700 px-[0.5em] py-[0.1em] text-center text-white">{row.roundScore}</span>
                  ) : (
                    row.roundScore
                  )}
                </td>
                {showTotal && <td className={cn(cell, "text-right text-(--result-muted)")}>{row.total}</td>}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {isPaging && (
        <div className="flex items-center justify-center gap-3 text-[clamp(0.9rem,min(1.3vw,2.08vh),1.15rem)] text-(--result-muted)">
          <span aria-hidden className="flex gap-1.5">
            {Array.from({ length: pageCount }, (_, index) => (
              <span
                key={index}
                className={cn(
                  "size-2.5 rounded-full border-2 border-current",
                  index === currentPage && "bg-current",
                )}
              />
            ))}
          </span>
          <span>
            Page {currentPage + 1} of {pageCount}
          </span>
        </div>
      )}
    </div>
  );
}
