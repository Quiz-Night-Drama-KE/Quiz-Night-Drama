import { TeamAvatar } from "@/components/brand/TeamAvatar";
import { formatSeconds } from "@/lib/live/scoring";
import type { VenueFastTeam } from "./venue";

const MEDALS = ["1st", "2nd", "3rd"];

/** While a question is open: the first three teams to lock in, with their time and score so far. Never whether they're right. */
export function FastestTeams({ teams }: Readonly<{ teams: VenueFastTeam[] }>) {
  if (!teams.length) return null;
  return (
    <section aria-label="Fastest to answer" className="grid gap-2">
      <h2 className="font-display text-[clamp(0.9rem,min(1.3vw,2.08vh),1.15rem)] font-semibold text-(--color-screen-muted)">Fastest to answer</h2>
      <ol className="flex flex-wrap gap-[clamp(0.5rem,1vw,1rem)]">
        {teams.map((team, index) => (
          <li
            key={team.name}
            className="flex items-center gap-2 rounded-pill bg-(--color-screen-surface) py-1 ps-1 pe-4 text-[clamp(0.95rem,min(1.5vw,2.4vh),1.35rem)] tabular-nums motion-safe:animate-in motion-safe:zoom-in-90 motion-safe:fade-in-0"
          >
            <TeamAvatar avatar={team.avatar} colour={team.colour} className="size-[2em]" />
            <span className="sr-only">{MEDALS[index]}: </span>
            <b>{team.name}</b>
            <span className="text-(--color-screen-muted)">
              {formatSeconds(team.answerMs)}, {team.score} pts
            </span>
          </li>
        ))}
      </ol>
    </section>
  );
}
