import { Centered } from "./Centered";
import { QuestionScreen } from "./QuestionScreen";
import { Standings } from "./Standings";
import type { VenueView } from "./venue";
import { VenueLobby } from "./VenueLobby";
import { plural, roundLabel } from "./venueStyles";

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
  if ((view.phase === "marking" || view.phase === "final") && view.standings)
    return <Standings view={view} isFinal={view.phase === "final"} />;
  if (view.phase === "final") {
    return (
      <Centered title="Winners coming up…">
        The host is settling {view.openDisputes} flagged mark
        {plural(view.openDisputes)}.
      </Centered>
    );
  }
  return <Centered title={roundLabel(view.round)} />;
}
