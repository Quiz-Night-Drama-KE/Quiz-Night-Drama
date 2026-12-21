import { cn } from "@/lib/utils";
import type { CheckinTally } from "@/lib/live/checkins";

/** One colour per answer on the venue screen, so the room can tell them apart at a glance. */
const SCREEN_FILLS = ["bg-mint-400", "bg-butter-400", "bg-cyan-500", "bg-pink-500"];

/** The break's "How's it going?" check-in with live counts. */
export function CheckinStrip({ checkin, variant = "screen" }: Readonly<{ checkin: CheckinTally; variant?: "screen" | "host" }>) {
  const total = checkin.answers.reduce((sum, answer) => sum + answer.count, 0);
  if (variant === "host") {
    return (
      <section aria-label="Check-in" className="grid gap-2">
        <h2 className="font-bold">
          {checkin.question} <span className="font-semibold text-ink-600">(on your phones)</span>
        </h2>
        <ol className="grid gap-2">
          {checkin.answers.map((answer) => (
            <li key={answer.text} className="flex items-center justify-between gap-3 rounded-lg border border-ink-200 px-3 py-2 text-sm font-bold">
              <span>{answer.text}</span>
              <span className="font-display tabular-nums">
                {answer.count}
                <span className="sr-only"> of {total}</span>
              </span>
            </li>
          ))}
        </ol>
      </section>
    );
  }

  // On the TV: four big cards that fill up as teams vote, the favourite outlined.
  const most = Math.max(0, ...checkin.answers.map((answer) => answer.count));
  return (
    <section aria-label="Check-in" className="grid gap-[clamp(0.6rem,1.8vh,1.2rem)]">
      <h2 className="text-center font-display text-[clamp(1.4rem,min(2.6vw,4.16vh),2.4rem)] leading-tight font-extrabold text-balance">
        {checkin.question}{" "}
        <span className="font-semibold whitespace-nowrap text-(--color-screen-muted)">(on your phones)</span>
      </h2>
      <ol className="grid grid-cols-2 gap-[clamp(0.5rem,1.2vw,1rem)] min-[900px]:grid-cols-4">
        {checkin.answers.map((answer, index) => {
          const share = total ? answer.count / total : 0;
          const isLeading = most > 0 && answer.count === most;
          return (
            <li
              key={answer.text}
              className={cn(
                "relative isolate flex min-h-[clamp(5rem,13vh,9rem)] flex-col justify-between gap-2 overflow-hidden rounded-xl border-2 bg-(--color-screen-surface) p-[clamp(0.8rem,min(1.4vw,2.24vh),1.25rem)] transition-[border-color] duration-(--duration-slow)",
                isLeading ? "border-(--color-screen-fg)" : "border-transparent",
              )}
            >
              {/* The fill rises with the answer's share of the votes. */}
              <span
                aria-hidden
                className={cn("absolute inset-x-0 bottom-0 -z-10 opacity-35 transition-[height] duration-700 ease-out", SCREEN_FILLS[index % SCREEN_FILLS.length])}
                style={{ height: `${share * 100}%` }}
              />
              <span className="font-display text-[clamp(1rem,min(1.7vw,2.72vh),1.6rem)] leading-snug font-bold text-pretty">{answer.text}</span>
              <span className="font-display text-[clamp(2rem,min(4vw,6.4vh),3.8rem)] leading-none font-extrabold tabular-nums">
                {answer.count}
                <span className="sr-only"> of {total}</span>
              </span>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
