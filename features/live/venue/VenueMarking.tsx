"use client";

import { useAnswerReveal } from "../venueQuestion/useAnswerReveal";
import type { VenueView } from "../venueView/venue";
import { VenueCheckin } from "./VenueCheckin";
import { VenueRoundResults } from "./VenueRoundResults";

export function VenueMarking({ view }: Readonly<{ view: VenueView }>) {
  const stage = useAnswerReveal(`round:${view.round?.number ?? 0}`, view.resultsShown);
  if (stage !== "open" && view.roundResults) return <VenueRoundResults results={view.roundResults} stage={stage} />;
  if (view.checkin) return <VenueCheckin round={view.round} checkin={view.checkin} />;
  return null;
}
