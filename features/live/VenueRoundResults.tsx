import type { RoundResults } from "@/lib/live/scoring";
import { cn } from "@/lib/utils";
import { RoundResultsTable } from "./RoundResultsTable";
import { big, eyebrow } from "./venueStyles";

/** The venue screen after a round is marked: that round's results table. */
export function VenueRoundResults({ results }: Readonly<{ results: RoundResults }>) {
  return (
    <div className="mx-auto grid w-full max-w-300 gap-[clamp(1rem,3vh,1.75rem)]">
      <div className="grid justify-items-center gap-2 text-center">
        <p className={eyebrow}>
          Round {results.roundNumber + 1}
          {results.topic && ` · ${results.topic}`} results
        </p>
        <h1 className={cn(big, "text-[clamp(1.8rem,3.6vw,3.4rem)]")}>
          {results.isFinalRound ? "Last round marked" : "Check your marks on your phone"}
        </h1>
        <p className="text-[clamp(1rem,1.5vw,1.3rem)] text-(--color-screen-muted)">
          {results.isFinalRound
            ? "Totals stay secret until the winners are announced."
            : "Something wrong? Flag it there. Scores may change once flags are settled."}
        </p>
      </div>
      <RoundResultsTable results={results} variant="screen" />
    </div>
  );
}
