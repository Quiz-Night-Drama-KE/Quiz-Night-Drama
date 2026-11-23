import { TeamAvatar } from "@/components/brand/TeamAvatar";
import { ArrowDownIcon, ArrowUpIcon } from "@/components/icons";
import { formatSeconds } from "@/lib/live/scoring";
import { cn } from "@/lib/utils";
import type { VenueLeaderboardRow } from "./venue";
import { big, eyebrow, plural } from "./venueStyles";

/** Up or down since the last question, or nothing when the team kept its place. */
function Move({ move }: Readonly<{ move: number }>) {
  if (!move) return <span aria-hidden className="w-[2.4em]" />;
  const isUp = move > 0;
  const Icon = isUp ? ArrowUpIcon : ArrowDownIcon;
  return (
    <span className={cn("flex w-[2.4em] items-center gap-0.5 font-bold", isUp ? "text-mint-400" : "text-red-700")}>
      <Icon aria-hidden className="size-[0.9em]" />
      {Math.abs(move)}
      <span className="sr-only">{isUp ? " up" : " down"}</span>
    </span>
  );
}

/** After each question: the top teams, how they moved, and the time gap where points are level. */
export function VenueLeaderboard({ rows, roundLabel }: Readonly<{ rows: VenueLeaderboardRow[]; roundLabel: string }>) {
  return (
    <div className="mx-auto grid w-full max-w-[60rem] gap-[clamp(0.75rem,2.5vh,1.5rem)]">
      <div className="grid justify-items-center gap-1 text-center">
        <p className={eyebrow}>{roundLabel}</p>
        <h1 className={cn(big, "text-[clamp(1.8rem,min(3.6vw,5.76vh),3.4rem)]")}>Leaderboard</h1>
      </div>
      <ol aria-label="Leaderboard" className="grid gap-[clamp(0.3rem,1vh,0.6rem)]">
        {rows.map((row, index) => (
          <li
            key={row.name}
            style={{ animationDelay: `${index * 70}ms` }}
            className={cn(
              "flex items-center gap-[clamp(0.6rem,1.2vw,1.2rem)] rounded-lg bg-(--color-screen-surface) px-[clamp(0.7rem,1.4vw,1.3rem)] py-[clamp(0.3rem,1vh,0.65rem)] text-[clamp(1.05rem,min(1.9vw,3.04vh),1.75rem)] tabular-nums motion-safe:animate-in motion-safe:fade-in-0 motion-safe:slide-in-from-bottom-2 motion-safe:fill-mode-both",
              index === 0 && "ring-2 ring-pink-500",
            )}
          >
            <span className="w-[1.6em] text-center font-display font-extrabold">{row.rank}</span>
            <TeamAvatar avatar={row.avatar} colour={row.colour} className="size-[1.9em]" />
            <span className="min-w-0 flex-1 truncate font-bold">{row.name}</span>
            {row.behindMs !== null && (
              <span className="text-[0.75em] text-(--color-screen-muted)">
                +{formatSeconds(row.behindMs)}
                <span className="sr-only"> slower on the same points</span>
              </span>
            )}
            <Move move={row.move} />
            <span className="w-[4.5em] text-right font-display font-extrabold">
              {row.score}
              <span className="text-[0.6em] font-semibold text-(--color-screen-muted)"> pt{plural(row.score)}</span>
            </span>
          </li>
        ))}
      </ol>
      {rows.some((row) => row.behindMs !== null) && (
        <p className="text-center text-[clamp(0.9rem,min(1.3vw,2.08vh),1.15rem)] text-(--color-screen-muted)">
          Level on points? The faster team on the answers they got right goes ahead.
        </p>
      )}
    </div>
  );
}
