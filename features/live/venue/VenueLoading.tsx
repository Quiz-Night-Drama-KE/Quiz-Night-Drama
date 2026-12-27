import { DiamondMark } from "@/components/brand/DiamondMark";
import { LogoName } from "@/components/brand/LogoName";

/**
 * The venue screen while the game loads: the landing page's splash. The diamond spins in, its panels pop with a
 * pastel flash, and the name rises beneath, with "DRAMA" between its rules. It settles as the logo; reduced motion shows it still.
 */
export function VenueLoading() {
  return (
    <div role="status" className="grid justify-items-center gap-[2vh] text-ink-900">
      <DiamondMark tone="current" className="landing-splash-diamond h-[22vh] w-auto" panelClassName="landing-splash-panel" />
      <span className="grid justify-items-stretch gap-[1.2vh]">
        <span className="overflow-hidden pb-1">
          <LogoName tone="ink" className="landing-splash-name block h-[8vh]" />
        </span>
        <span className="landing-splash-drama flex w-full items-center gap-3 text-ink-900">
          <span className="landing-splash-rule h-px flex-1 bg-ink-900/40" />
          <span className="font-wordmark text-[2.2vh] leading-none font-medium tracking-[0.06em]">DRAMA</span>
          <span className="landing-splash-rule h-px flex-1 bg-ink-900/40" />
        </span>
      </span>
      <span className="sr-only">Loading…</span>
    </div>
  );
}
