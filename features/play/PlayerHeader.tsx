import { TeamAvatar } from "@/components/brand/TeamAvatar";
import { Chip } from "@/components/ui/badge";
import type { PlayerView } from "@/lib/live/playerView";
import { TeamCode } from "./TeamCode";

/** During play: the team in one row, the score once there is one, and the team code for switching phones. */
export function PlayerHeader({ view }: Readonly<{ view: PlayerView }>) {
  // Before any marks, "0 pts" says nothing.
  const hasScore = view.marked.length > 0 || view.result !== null;
  return (
    <div className="grid gap-2 border-b border-ink-200 pb-3">
      <div className="flex items-center gap-3">
        <TeamAvatar avatar={view.team.avatar} colour={view.team.colour} className="size-12 shrink-0 border-2 border-ink-900" />
        <div className="min-w-0 flex-1">
          <h1 className="line-clamp-2 font-display text-[1.5rem] leading-tight font-extrabold break-words">{view.team.name}</h1>
          <p className="line-clamp-1 text-sm break-words text-ink-600">{view.title}</p>
        </div>
        {hasScore && (
          <Chip variant="info" className="shrink-0 text-base">
            {view.score} pts
          </Chip>
        )}
      </div>
      {view.team.code && <TeamCode code={view.team.code} compact />}
    </div>
  );
}
