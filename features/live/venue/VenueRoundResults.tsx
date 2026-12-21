import type { RoundResults } from "@/lib/live/scoring";
import { cn } from "@/lib/utils";
import { CheckinStrip } from "../results/CheckinStrip";
import { RoundResultsTable } from "../results/RoundResultsTable";
import type { CheckinTally } from "@/lib/live/checkins";
import { big, eyebrow } from "./venueStyles";

/** The venue screen after a round is marked: that round's results table. */
export function VenueRoundResults({ results, checkin = null }: Readonly<{ results: RoundResults; checkin?: CheckinTally | null }>) {
  return (
    <div className="mx-auto grid w-full max-w-300 gap-[clamp(1rem,3vh,1.75rem)]">
      <div className="grid justify-items-center gap-2 text-center">
        <p className={eyebrow}>
          Round {results.roundNumber + 1}
          {results.topic && `, ${results.topic}`} results
        </p>
        <h1 className={cn(big, "text-[clamp(1.8rem,min(3.6vw,5.76vh),3.4rem)]")}>
          {results.isFinalRound ? "Last round marked" : "Here’s how that round went"}
        </h1>
        <p className="text-[clamp(1rem,min(1.5vw,2.4vh),1.3rem)] text-(--color-screen-muted)">
          {results.isFinalRound
            ? "Totals stay secret until the winners are announced."
            : "Scores may still change if the host adjusts a mark."}
        </p>
      </div>
      <RoundResultsTable results={results} variant="screen" />
      {checkin && <CheckinStrip checkin={checkin} />}
    </div>
  );
}
