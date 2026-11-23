import { cn } from "@/lib/utils";
import type { CheckinTally } from "@/lib/live/checkins";

/** The break's "How's it going?" check-in with live counts. Compact, so it fits under the results on one screen. */
export function CheckinStrip({ checkin, variant = "screen" }: Readonly<{ checkin: CheckinTally; variant?: "screen" | "host" }>) {
  const isScreen = variant === "screen";
  const total = checkin.answers.reduce((sum, answer) => sum + answer.count, 0);
  return (
    <section aria-label="Check-in" className="grid gap-2">
      <h2 className={cn("font-display font-extrabold", isScreen ? "text-center text-[clamp(1.1rem,min(1.8vw,2.88vh),1.6rem)]" : "font-bold")}>
        {checkin.question} <span className="font-semibold text-(--color-screen-muted)">(on your phones)</span>
      </h2>
      <ol className={cn("grid gap-2", isScreen ? "grid-cols-2 min-[900px]:grid-cols-4" : "")}>
        {checkin.answers.map((answer) => (
          <li
            key={answer.text}
            className={cn(
              "flex items-center justify-between gap-3 rounded-lg px-3 py-2 font-bold",
              isScreen ? "bg-(--color-screen-surface) text-[clamp(0.85rem,min(1.2vw,1.92vh),1.1rem)]" : "border border-ink-200 text-sm",
            )}
          >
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
