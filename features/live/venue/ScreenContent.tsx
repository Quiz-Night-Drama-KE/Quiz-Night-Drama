import { BreakScreen } from "./BreakScreen";
import { Centered } from "./Centered";
import { NoGameScreen } from "./NoGameScreen";
import { QuestionScreen } from "../venueQuestion/QuestionScreen";
import type { VenueView } from "../venueView/venue";
import { VenueMarking } from "./VenueMarking";
import { VenueLobby } from "./VenueLobby";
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
  // After a round: the check-in first, then the results once the host reveals them.
  if (view.phase === "marking") return <VenueMarking view={view} />;
  if (view.phase === "final" || (view.phase === "closed" && view.reveal)) return <BreakScreen view={view} />;
  return <Centered title={roundLabel(view.round)} />;
}
