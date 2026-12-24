"use client";

import { useAnswerReveal } from "../venueQuestion/useAnswerReveal";
import type { VenueView } from "../venueView/venue";
import { VenueCheckin } from "./VenueCheckin";
import { VenueRoundResults } from "./VenueRoundResults";

/**
 * The venue screen after a round: the check-in while the host marks, then, when the host reveals
 * them, a drumroll and the round's results. A screen opened after the reveal skips the drumroll.
 */
export function VenueMarking({ view }: Readonly<{ view: VenueView }>) {
  const stage = useAnswerReveal(`round:${view.round?.number ?? 0}`, view.resultsShown);
  if (stage !== "open" && view.roundResults) return <VenueRoundResults results={view.roundResults} stage={stage} />;
  if (view.checkin) return <VenueCheckin round={view.round} checkin={view.checkin} />;
  return null;
}
