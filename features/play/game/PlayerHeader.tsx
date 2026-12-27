import { TeamAvatar } from "@/components/brand/TeamAvatar";
import type { PlayerView } from "@/lib/live/playerView";
import { TeamCode } from "../join/TeamCode";

/**
 * During play: the team in one row and the team code for switching phones, ruled off from the game below.
 * No score: points wait for the round results on the venue screen, so the surprise holds.
 */
export function PlayerHeader({ view }: Readonly<{ view: PlayerView }>) {
  return (
    <div className="grid gap-2 border-b-2 border-ink-900/10 pb-3">
      <div className="flex items-center gap-3">
        <TeamAvatar avatar={view.team.avatar} colour={view.team.colour} className="size-12 shrink-0 rounded-full border-2 border-ink-900" />
        <div className="min-w-0 flex-1">
          <h1 className="line-clamp-2 font-display text-[1.35rem] leading-tight font-extrabold wrap-break-word">{view.team.name}</h1>
          <p className="line-clamp-1 text-sm wrap-break-word text-ink-600">{view.title}</p>
        </div>
      </div>
      {view.team.code && <TeamCode code={view.team.code} compact />}
    </div>
  );
}
