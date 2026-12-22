import { TeamAvatar } from "@/components/brand/TeamAvatar";
import { cn } from "@/lib/utils";
import type { GameTeam } from "../hostGameTypes";

/** A team as its phone shows it: avatar and colour, then name, so the host can match a phone to a team. */
export function TeamLabel({ team, className }: Readonly<{ team: Pick<GameTeam, "name" | "avatar" | "colour">; className?: string }>) {
  return (
    <span className={cn("inline-flex min-w-0 items-center gap-1.5", className)}>
      <TeamAvatar avatar={team.avatar} colour={team.colour} className="size-6 shrink-0" />
      <span className="min-w-0 truncate">{team.name}</span>
    </span>
  );
}
