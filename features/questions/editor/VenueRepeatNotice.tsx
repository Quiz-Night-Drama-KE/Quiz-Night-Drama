import { Button } from "@/components/ui/button";
import { Notice } from "@/components/ui/feedback/notice";
import type { VenueRepeat } from "@/features/questions/editor/saveQuestion";
import { formatDay } from "@/lib/nights/dates";

type VenueRepeatNoticeProps = { venueRepeat: VenueRepeat; isPending: boolean; onSaveAnyway: () => void };

/** Warns that the venue's regulars have heard this question before. */
export function VenueRepeatNotice({ venueRepeat, isPending, onSaveAnyway }: Readonly<VenueRepeatNoticeProps>) {
  const usedOn = formatDay(venueRepeat.usedOn);
  return (
    <Notice
      tone="warning"
      title="Already asked at this venue"
      action={
        <Button variant="outline" size="sm" disabled={isPending} onClick={onSaveAnyway}>
          Save anyway
        </Button>
      }
    >
      “{venueRepeat.text}” was asked here on {usedOn}. The same regulars may remember it.
    </Notice>
  );
}
