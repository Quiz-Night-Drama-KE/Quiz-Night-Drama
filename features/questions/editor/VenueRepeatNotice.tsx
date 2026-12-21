import { Button } from "@/components/ui/button";
import { Notice } from "@/components/ui/feedback/notice";
import type { VenueRepeat } from "@/features/questions/editor/saveQuestion";

type VenueRepeatNoticeProps = { venueRepeat: VenueRepeat; isPending: boolean; onSaveAnyway: () => void };

/** Warns that the venue's regulars have heard this question before. */
export function VenueRepeatNotice({ venueRepeat, isPending, onSaveAnyway }: Readonly<VenueRepeatNoticeProps>) {
  const usedOn = new Date(`${venueRepeat.usedOn}T12:00:00`).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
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
