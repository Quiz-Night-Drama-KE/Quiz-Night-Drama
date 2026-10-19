import { Notice } from "@/components/ui/notice";
import type { NightReadiness } from "@/lib/nights/readiness";

/** Shows what's still needed before the night can go live, rather than a silently disabled button. */
export function ReadinessLine({ readiness }: Readonly<{ readiness: NightReadiness }>) {
  if (readiness.blocker) {
    return (
      <Notice tone="warning" title="Not ready to go live yet" className="mt-1">
        {readiness.blocker}
      </Notice>
    );
  }
  const short = readiness.shortRoundCount;
  return (
    <Notice tone="success" title="Ready to go live" className="mt-1">
      {short > 0 ? `${short} ${short === 1 ? "round has" : "rounds have"} fewer questions than planned.` : "Every round is full and reviewed."}
    </Notice>
  );
}
