import type { useScreenWakeLock } from "./useScreenWakeLock";
import { WakeLockToggle } from "./WakeLockToggle";

type Props = { wakeLock: ReturnType<typeof useScreenWakeLock>; leaveGame: React.ReactNode };

/** Before the first question: the quiet moment to get the phone ready, then wait for the host. */
export function PlayerLobby({ wakeLock, leaveGame }: Readonly<Props>) {
  return (
    <section aria-labelledby="lobby-heading" className="grid gap-4">
      <div className="grid gap-1">
        <h2 id="lobby-heading" className="font-display text-xl font-extrabold">
          You’re in
        </h2>
        <p className="text-ink-600">Keep this page open. Questions will appear here and on the venue screen when the host starts.</p>
      </div>
      <WakeLockToggle wakeLock={wakeLock} />
      <p role="status" className="flex items-center gap-2 font-bold text-ink-700">
        <span aria-hidden className="size-2 rounded-full bg-magenta-700 motion-safe:animate-pulse" />
        Waiting for the host to start…
      </p>
      {leaveGame}
    </section>
  );
}
