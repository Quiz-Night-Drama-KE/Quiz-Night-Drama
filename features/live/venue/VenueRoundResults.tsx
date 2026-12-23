import type { RoundResults } from "@/lib/live/scoring";
import { cn } from "@/lib/utils";
import { RoundResultsTable } from "../results/RoundResultsTable";
import { AnswerDrumroll } from "../venueQuestion/AnswerDrumroll";
import type { RevealStage } from "../venueQuestion/useAnswerReveal";
import { big, eyebrow } from "./venueStyles";

/**
 * The venue screen once the host reveals a marked round: a drumroll, then that round's results
 * with the whole screen to themselves, so every team's row reads from the back of the room.
 */
export function VenueRoundResults({ results, stage = "revealed" }: Readonly<{ results: RoundResults; stage?: RevealStage }>) {
  const label = `Round ${results.roundNumber + 1}${results.topic ? `, ${results.topic}` : ""} results`;
  if (stage !== "revealed") {
    return (
      <div className="grid min-h-[50vh] place-content-center justify-items-center gap-6 text-center">
        <p className={eyebrow}>{label}</p>
        <AnswerDrumroll className="justify-self-center" />
      </div>
    );
  }
  return (
    <div className="mx-auto grid w-full max-w-300 gap-[clamp(1rem,3vh,1.75rem)] motion-safe:animate-in motion-safe:fade-in-0 motion-safe:duration-500">
      <div className="grid justify-items-center gap-2 text-center">
        <p className={eyebrow}>{label}</p>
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
    </div>
  );
}
