"use client";

import { useEffect, useState } from "react";
import { CheckIcon, XIcon } from "@/components/icons";
import type { QuestionResult, RoundResults } from "@/lib/live/scoring";
import { cn } from "@/lib/utils";
import { usePrefersReducedMotion } from "./usePrefersReducedMotion";

/** Rows the venue screen shows at once before paging. */
export const SCREEN_PAGE_SIZE = 8;
/** How long each page stays up on the venue screen. */
export const SCREEN_PAGE_MS = 8000;

function ResultMark({ result, isScreen }: Readonly<{ result: QuestionResult; isScreen: boolean }>) {
  const size = isScreen ? "size-[clamp(1.6rem,min(2.4vw,3.84vh),2.2rem)]" : "size-6";
  const icon = isScreen ? "size-[60%]" : "size-3.5";
  if (result === "none") {
    return (
      <span className="text-(--result-muted)">
        <span aria-hidden>–</span>
        <span className="sr-only">no answer</span>
      </span>
    );
  }
  if (result === "partial") {
    return (
      <span className={cn("inline-grid place-items-center rounded-full bg-warning-bg font-display font-extrabold text-warning", size, isScreen ? "text-[clamp(0.8rem,min(1.2vw,1.92vh),1.1rem)]" : "text-[0.7rem]")}>
        <span aria-hidden>½</span>
        <span className="sr-only">partly right</span>
      </span>
    );
  }
  const isCorrect = result === "correct";
  return (
    <span
      className={cn(
        "inline-grid place-items-center rounded-full",
        size,
        isCorrect ? "bg-success-bg text-success" : "bg-danger-bg text-danger",
      )}
    >
      {isCorrect ? <CheckIcon aria-hidden className={icon} /> : <XIcon aria-hidden className={icon} />}
      <span className="sr-only">{isCorrect ? "correct" : "wrong"}</span>
    </span>
  );
}

type RoundResultsTableProps = {
  results: RoundResults;
  /** "screen" is sized for a TV across the room and pages through long lists. */
  variant?: "screen" | "host";
};

/** One round's results: teams ranked by that round's score, with a mark per question. */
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
        "grid gap-3",
        isScreen
          ? "[--result-muted:var(--color-screen-muted)] [--result-line:var(--color-screen-line)]"
          : "[--result-muted:var(--color-ink-600)] [--result-line:var(--color-ink-100)]",
      )}
    >
      <div className={cn(!isPaging && pageCount > 1 && "max-h-[60vh] overflow-y-auto rounded-lg")} tabIndex={!isPaging && pageCount > 1 ? 0 : undefined}>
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
            {rows.map((row) => (
              <tr key={row.teamId} className={cn("border-b border-(--result-line)", isScreen && row.rank === 1 && "bg-(--color-screen-surface)")}>
                <td className={cn(cell, "font-display font-extrabold")}>{row.rank}</td>
                <th scope="row" className={cn(cell, "max-w-0 truncate text-left font-semibold")}>
                  {row.name}
                </th>
                {row.results.map((result, index) => (
                  <td key={index} className={cn(cell, "text-center")}>
                    <ResultMark result={result} isScreen={isScreen} />
                  </td>
                ))}
                <td className={cn(cell, "text-right font-display font-extrabold")}>{row.roundScore}</td>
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
