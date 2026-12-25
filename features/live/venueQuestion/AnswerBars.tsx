import { CheckIcon } from "@/components/icons";
import { cn } from "@/lib/utils";
import type { VenueQuestion } from "../venueView/venue";

const LETTERS = "ABCDEFGH";

/**
 * How the room answered: a bar per option, growing to its share of the teams. Once time is up the
 * right option(s) light up mint with a tick. Polls show the same bars live, with nothing marked right.
 */
export function AnswerBars({ counts, isPoll }: Readonly<{ counts: NonNullable<VenueQuestion["optionCounts"]>; isPoll: boolean }>) {
  const most = Math.max(1, ...counts.map((entry) => entry.count));
  return (
    <ol aria-label={isPoll ? "Poll results" : "How the room answered"} className="grid gap-[clamp(0.4rem,1.2vh,0.75rem)] min-[700px]:grid-cols-2">
      {counts.map((entry, index) => (
        <li
          key={entry.option}
          className={cn(
            "relative flex items-center gap-4 overflow-hidden rounded-lg border-2 bg-(--color-screen-surface) px-[clamp(0.9rem,min(1.5vw,2.4vh),1.4rem)] py-[clamp(0.6rem,1.2vh,1rem)] text-[clamp(1.1rem,min(2vw,3.2vh),1.85rem)] font-bold",
            entry.isCorrect ? "border-mint-400" : "border-(--color-screen-line)",
          )}
        >
          <span
            aria-hidden
            style={{ width: `${(entry.count / most) * 100}%` }}
            className={cn(
              "absolute inset-y-0 left-0 origin-left motion-safe:animate-in motion-safe:slide-in-from-left motion-safe:duration-700",
              entry.isCorrect ? "bg-mint-400/35" : "bg-(--color-screen-line)/60",
            )}
          />
          <span
            aria-hidden
            className={cn(
              "relative grid size-[clamp(2rem,min(3vw,4.8vh),2.8rem)] shrink-0 place-items-center rounded-[22%] font-display text-[0.8em] font-extrabold",
              entry.isCorrect ? "bg-mint-400 text-indigo-800" : "bg-indigo-700 text-white",
            )}
          >
            {entry.isCorrect ? <CheckIcon className="size-[0.9em]" /> : LETTERS[index]}
          </span>
          <span className="relative min-w-0 flex-1 wrap-break-word">
            <span className="sr-only">{LETTERS[index]}. </span>
            {entry.option}
            {entry.isCorrect && <span className="sr-only"> (right answer)</span>}
          </span>
          <span className="relative font-display font-extrabold tabular-nums">
            {entry.count}
            <span className="sr-only"> {entry.count === 1 ? "team" : "teams"}</span>
          </span>
        </li>
      ))}
    </ol>
  );
}
