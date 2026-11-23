import { TeamAvatar } from "@/components/brand/TeamAvatar";
import { Volume2Icon, VolumeXIcon } from "@/components/icons";
import { Chip } from "@/components/ui/badge";
import { Toggle } from "@/components/ui/toggle";
import type { PlayerView } from "@/lib/live/playerView";

type Props = { view: PlayerView; isSoundOn: boolean; toggleSound: () => void };

/** Team name, quiz title, the new-question sound toggle and the running score. */
export function PlayerHeader({ view, isSoundOn, toggleSound }: Readonly<Props>) {
  return (
    <div className="flex items-center justify-between gap-3">
      <div className="flex min-w-0 items-center gap-3">
        <TeamAvatar avatar={view.team.avatar} colour={view.team.colour} className="size-12" />
        <div className="min-w-0">
          <h1 className="font-display text-[1.5rem] leading-tight font-extrabold">{view.team.name}</h1>
          <p className="text-sm text-ink-600">{view.title}</p>
          {view.team.code && (
            <p className="text-xs text-ink-600">
              Team code <b className="font-mono tracking-[0.15em] text-ink-900">{view.team.code}</b>: to switch phones
            </p>
          )}
        </div>
      </div>
      <div className="flex items-center gap-1">
        <Toggle pressed={isSoundOn} onPressedChange={toggleSound} size="sm" aria-label={isSoundOn ? "Turn the new-question sound off" : "Turn the new-question sound on"} className="size-9 justify-center px-0 data-pressed:bg-indigo-100 data-pressed:text-indigo-700">
          {isSoundOn ? <Volume2Icon aria-hidden /> : <VolumeXIcon aria-hidden />}
        </Toggle>
        <Chip variant="info" className="text-base">
          {view.score} pts
        </Chip>
      </div>
    </div>
  );
}
