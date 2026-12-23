import type { CheckinTally } from "@/lib/live/checkins";
import { CheckinStrip } from "../results/CheckinStrip";
import type { VenueView } from "../venueView/venue";
import { eyebrow } from "./venueStyles";

/** The venue screen right after a round: the check-in on its own while the host marks. The results come when the host reveals them. */
export function VenueCheckin({ round, checkin }: Readonly<{ round: VenueView["round"]; checkin: CheckinTally }>) {
  return (
    <div className="mx-auto grid min-h-[60vh] w-full max-w-300 content-center gap-[clamp(1rem,3vh,2rem)]">
      {round && (
        <p className={`${eyebrow} text-center`}>
          Round {round.number + 1}
          {round.topic && `, ${round.topic}`} is over. Results coming up
        </p>
      )}
      <CheckinStrip checkin={checkin} />
    </div>
  );
}
