import { TeamAvatar } from "@/components/brand/TeamAvatar";
import type { VenueFastTeam } from "../venueView/venue";

/**
 * While a question is open: the first four teams to lock in, in order. No times, points or whether
 * they're right, so standings stay a surprise until the round is marked.
 */
export function FastestTeams({ teams }: Readonly<{ teams: VenueFastTeam[] }>) {
  if (!teams.length) return null;
  return (
    <section aria-label="Fastest to answer" className="grid gap-2">
      <h2 className="font-display text-[clamp(0.9rem,min(1.3vw,2.08vh),1.15rem)] font-semibold text-(--color-screen-muted)">Fastest to answer</h2>
      <ol className="grid grid-cols-2 gap-[clamp(0.5rem,1vw,1rem)] min-[900px]:grid-cols-4">
        {teams.map((team, index) => (
          <li
            key={team.name}
            className="flex min-w-0 items-center gap-2 rounded-pill bg-(--color-screen-surface) py-1 ps-1 pe-4 text-[clamp(0.95rem,min(1.5vw,2.4vh),1.35rem)] motion-safe:animate-in motion-safe:zoom-in-90 motion-safe:fade-in-0"
          >
            <span
              aria-hidden
              className="grid size-[1.6em] shrink-0 place-items-center rounded-full bg-pink-500 font-display text-[0.85em] font-extrabold text-indigo-700"
            >
              {index + 1}
            </span>
            <TeamAvatar avatar={team.avatar} colour={team.colour} className="size-[2em]" />
            <span className="sr-only">{index + 1}. </span>
            <b className="truncate">{team.name}</b>
          </li>
        ))}
      </ol>
    </section>
  );
}
