import { TrophyTileIcon } from "@/components/icons";
import { cn } from "@/lib/utils";
import type { VenueView } from "./venue";
import { big, eyebrow, roundLabel } from "./venueStyles";

type Standing = NonNullable<VenueView["standings"]>[number];

function headingFor(standings: Standing[], isFinal: boolean): string {
  if (!isFinal) return "Check your marks on your phone";
  const winner = standings[0];
  if (!winner) return "And the winners are…";
  const isShared = standings.filter((entry) => entry.rank === 1).length > 1;
  return `${winner.name} win${isShared ? " it together" : "s"}!`;
}

function rankBadgeClass(rank: number): string {
  if (rank === 1) return "bg-white text-indigo-700";
  if (rank <= 3) return "bg-indigo-700 text-white";
  return "border-2 border-(--color-screen-line)";
}

/** Standings after a round is marked, or the final results. */
export function Standings({
  view,
  isFinal,
}: Readonly<{ view: VenueView; isFinal: boolean }>) {
  const standings = view.standings ?? [];
  return (
    <div className="mx-auto grid w-full max-w-250 gap-[clamp(1rem,3vh,1.75rem)]">
      <div className="grid justify-items-center gap-2 text-center">
        {isFinal && (
          <TrophyTileIcon
            aria-hidden
            className="size-[clamp(3rem,6vw,5rem)] text-pink-500"
          />
        )}
        <p className={eyebrow}>
          {isFinal ? "Final standings" : `${roundLabel(view.round)} marked`}
        </p>
        <h1 className={cn(big, "text-[clamp(1.8rem,3.6vw,3.4rem)]")}>
          {headingFor(standings, isFinal)}
        </h1>
        {!isFinal && (
          <p className="text-[clamp(1rem,1.5vw,1.3rem)] text-(--color-screen-muted)">
            Something wrong? Flag it there. Standings may change once flags are
            settled.
          </p>
        )}
      </div>
      <ol className="grid gap-2">
        {standings.map((entry) => {
          const isTop = entry.rank <= 3;
          return (
            <li
              key={entry.teamId}
              className={cn(
                "flex items-center gap-4 rounded-lg px-[clamp(0.9rem,1.5vw,1.4rem)] py-[clamp(0.5rem,1.2vh,0.9rem)] text-[clamp(1.2rem,2.2vw,2rem)] tabular-nums",
                entry.rank === 1
                  ? "bg-pink-500 text-indigo-700"
                  : "bg-(--color-screen-surface)",
              )}
            >
              <span
                aria-hidden
                className={cn(
                  "grid size-[clamp(2.2rem,3.4vw,3rem)] shrink-0 place-items-center rounded-full font-display text-[clamp(1rem,1.6vw,1.4rem)] font-extrabold",
                  rankBadgeClass(entry.rank),
                )}
              >
                {entry.rank}
              </span>
              <span className="sr-only">{entry.rank}. </span>
              <span
                className={cn("min-w-0 flex-1 truncate", isTop && "font-bold")}
              >
                {entry.name}
              </span>
              <b className="font-display font-extrabold">{entry.score}</b>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
