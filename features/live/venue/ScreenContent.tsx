import { BreakScreen } from "./BreakScreen";
import { Centered } from "./Centered";
import { NoGameScreen } from "./NoGameScreen";
import { QuestionScreen } from "../venueQuestion/QuestionScreen";
import type { VenueView } from "../venueView/venue";
import { VenueLobby } from "./VenueLobby";
import { VenueRoundResults } from "./VenueRoundResults";
import { roundLabel } from "./venueStyles";

/** Picks what the venue screen shows for the game's phase. */
export function ScreenContent({
  view,
}: Readonly<{ view: VenueView | null | undefined }>) {
  if (view === undefined)
    return <p className="text-center text-(--color-screen-muted)">Loading…</p>;
  if (view === null) return <NoGameScreen />;
  if (view.phase === "lobby") return <VenueLobby view={view} />;
  if (view.phase === "question" && view.question)
    return <QuestionScreen view={view} question={view.question} />;
  if (view.phase === "marking" && view.roundResults)
    return <VenueRoundResults results={view.roundResults} checkin={view.checkin} />;
  if (view.phase === "final") return <BreakScreen view={view} />;
  return <Centered title={roundLabel(view.round)} />;
}
