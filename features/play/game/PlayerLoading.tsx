import { SplashLogo } from "@/components/brand/SplashLogo";

/**
 * The phone while it finds the team's game: the splash logo in the middle of the screen, then a quiet line with
 * three dots that keep bouncing until the game arrives.
 */
export function PlayerLoading() {
  return (
    <div role="status" className="grid min-h-[72dvh] place-content-center justify-items-center gap-8 text-center">
      <SplashLogo className="text-[2.6rem]" />
      <p className="landing-splash-later flex items-center gap-2 font-display text-lg font-extrabold text-ink-700">
        Finding your game
        <span aria-hidden className="flex gap-1">
          <span className="player-loading-dot size-1.5 rounded-full bg-magenta-700" />
          <span className="player-loading-dot size-1.5 rounded-full bg-magenta-700 [animation-delay:150ms]" />
          <span className="player-loading-dot size-1.5 rounded-full bg-magenta-700 [animation-delay:300ms]" />
        </span>
      </p>
    </div>
  );
}
