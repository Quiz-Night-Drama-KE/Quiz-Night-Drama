import { SparklesIcon, TrophyTileIcon } from "@/components/icons";
import { cn } from "@/lib/utils";
import { display } from "../playStyles";
import { Confetti } from "@/components/brand/Confetti";
import { plural } from "@/lib/format/plural";

/** "1st", "2nd", "3rd", "11th", "22nd"… */
export function ordinal(rank: number): string {
  const tens = rank % 100;
  const suffix = tens >= 11 && tens <= 13 ? "th" : ({ 1: "st", 2: "nd", 3: "rd" } as Record<number, string>)[rank % 10] ?? "th";
  return `${rank}${suffix}`;
}

type Props = { rank: number | null; teamCount: number | null; score: number };

const LINES: Record<number, string> = {
  1: "Winners! The night is yours.",
  2: "So close. A brilliant second place.",
  3: "On the podium. Well played!",
};

/** The team's finish, tiered by place: the winners get the trophy and confetti, the podium a medal, everyone a warm word. */
export function FinalPlace({ rank, teamCount, score }: Readonly<Props>) {
  const scoreLine = (
    <p className="font-display text-xl font-extrabold tabular-nums">
      {plural(score, "point")}
    </p>
  );
  if (rank === null) {
    return (
      <div className="grid justify-items-center gap-1 text-center text-ink-900">
        {scoreLine}
        <p>Thanks for playing! Your host has the final standings.</p>
      </div>
    );
  }
  const isWinner = rank === 1;
  const isPodium = rank <= 3;
  return (
    <div
      className={cn(
        "relative grid w-full justify-items-center gap-1.5 overflow-hidden rounded-lg px-4 py-5 text-center",
        isWinner ? "bg-pink-500 text-ink-900" : isPodium ? "bg-butter-100 text-ink-900" : "bg-indigo-50 text-indigo-800",
      )}
    >
      {isWinner && <Confetti />}
      {isWinner && <TrophyTileIcon aria-hidden className="relative size-16 text-indigo-700 motion-safe:animate-in motion-safe:zoom-in-50 motion-safe:duration-500 motion-safe:ease-(--ease-pop)" />}
      {isPodium && !isWinner && (
        <span aria-hidden className={cn("grid size-14 place-items-center rounded-full border-(length:--outline-width) border-ink-900", rank === 2 ? "bg-ink-200" : "bg-butter-400")}>
          <SparklesIcon className="size-7" />
        </span>
      )}
      <p className={cn(display, "relative text-[3.5rem] leading-none")}>
        {ordinal(rank)}
        {teamCount !== null && <span className="sr-only"> of {teamCount} teams</span>}
      </p>
      {teamCount !== null && <p aria-hidden className="relative font-bold">of {teamCount} teams</p>}
      <div className="relative">{scoreLine}</div>
      <p className="relative font-bold">{LINES[rank] ?? "Thanks for playing. See you at the next quiz night!"}</p>
    </div>
  );
}
