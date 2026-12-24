import { TeamAvatar } from "@/components/brand/TeamAvatar";
import { cn } from "@/lib/utils";
import type { VenueTeam } from "../venueView/venue";

/** Teams as avatar-and-name pills on the venue screen, newest last; past `limit`, a count of the rest. */
export function VenueTeamChips({ teams, limit, className }: Readonly<{ teams: VenueTeam[]; limit: number; className?: string }>) {
  const shown = teams.slice(-limit);
  const hiddenCount = teams.length - shown.length;
  return (
    <ul className={cn("flex flex-wrap gap-1.5", className)}>
      {hiddenCount > 0 && (
        <li className="rounded-pill px-3 py-1 text-[clamp(0.9rem,min(1.2vw,1.92vh),1.1rem)] font-bold text-(--color-screen-muted)">+{hiddenCount} more</li>
      )}
      {shown.map((team) => (
        <li
          key={team.name}
          className="flex items-center gap-2 rounded-pill bg-(--color-screen-bg) py-1 ps-1 pe-3 text-[clamp(0.9rem,min(1.2vw,1.92vh),1.1rem)] font-bold animate-in fade-in-0 zoom-in-95"
        >
          <TeamAvatar avatar={team.avatar} colour={team.colour} className="size-[1.9em]" />
          {team.name}
        </li>
      ))}
    </ul>
  );
}
