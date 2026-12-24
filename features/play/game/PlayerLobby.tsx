import type { PlayerView } from "@/lib/live/playerView";
import { TeamCode } from "../join/TeamCode";
import { TeamHero } from "../join/TeamHero";

type Props = { view: PlayerView; leaveGame: React.ReactNode };

/** Before the first question: the team's card, then a calm wait for the host. */
export function PlayerLobby({ view, leaveGame }: Readonly<Props>) {
  return (
    <div className="grid gap-5">
      <TeamHero name={view.team.name} avatar={view.team.avatar} colour={view.team.colour} subtitle={view.title}>
        <p role="status" className="flex items-center gap-2 rounded-pill bg-indigo-50 px-4 py-2 font-bold text-indigo-800">
          <span aria-hidden className="size-2 rounded-full bg-magenta-700 motion-safe:animate-pulse" />
          You’re in. Waiting for the host…
        </p>
        {view.team.code && (
          <div className="w-full border-t border-ink-200 pt-4 text-left">
            <TeamCode code={view.team.code} />
          </div>
        )}
      </TeamHero>
      <p className="text-center text-ink-600">Questions will appear here and on the venue screen. If your phone locks or you switch apps, just come back to this page: you stay in.</p>
      <div className="justify-self-center">{leaveGame}</div>
    </div>
  );
}
