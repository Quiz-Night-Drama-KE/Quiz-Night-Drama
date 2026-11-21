import { BreakScreen } from "./BreakScreen";
import { Centered } from "./Centered";
import { QuestionScreen } from "./QuestionScreen";
import type { VenueView } from "./venue";
import { VenueLobby } from "./VenueLobby";
import { VenueRoundResults } from "./VenueRoundResults";
import { roundLabel } from "./venueStyles";

/** Picks what the venue screen shows for the game's phase. */
export function ScreenContent({
  view,
}: Readonly<{ view: VenueView | null | undefined }>) {
  if (view === undefined)
    return <p className="text-center text-(--color-screen-muted)">Loading…</p>;
  if (view === null)
    return (
      <Centered title="No game is running">
        Start a night from Go live, and this screen shows the PIN for teams to
        join.
      </Centered>
    );
  if (view.phase === "lobby") return <VenueLobby view={view} />;
  if (view.phase === "question" && view.question)
    return <QuestionScreen view={view} question={view.question} />;
  if (view.phase === "marking" && view.roundResults)
    return <VenueRoundResults results={view.roundResults} />;
  if (view.phase === "final") return <BreakScreen view={view} />;
  return <Centered title={roundLabel(view.round)} />;
}
