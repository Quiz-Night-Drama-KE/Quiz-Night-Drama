import { cn } from "@/lib/utils";
import { DiamondMark } from "./DiamondMark";
import { LogoName } from "./LogoName";

/**
 * The full logo, played in as on the landing page's splash: the diamond spins in with its panels popping in pastel
 * flashes, "QuizNight" rises beneath, then the rules draw out either side of "DRAMA". It settles as the still logo;
 * reduced motion shows it still from the start. Size it with a text size (the name's height). Decorative.
 */
export function SplashLogo({ className }: Readonly<{ className?: string }>) {
  return (
    <span aria-hidden className={cn("grid justify-items-center gap-[0.3em] text-ink-900", className)}>
      <DiamondMark tone="current" className="landing-splash-diamond h-[2.75em] w-auto" panelClassName="landing-splash-panel" />
      <span className="grid justify-items-stretch gap-[0.15em]">
        <span className="overflow-hidden pb-[0.05em]">
          <LogoName tone="ink" className="landing-splash-name block h-[1em]" />
        </span>
        <span className="landing-splash-drama flex w-full items-center gap-[0.35em]">
          <span className="landing-splash-rule h-px flex-1 bg-ink-900/40" />
          <span className="font-wordmark text-[0.28em] leading-none font-medium tracking-[0.06em]">DRAMA</span>
          <span className="landing-splash-rule h-px flex-1 bg-ink-900/40" />
        </span>
      </span>
    </span>
  );
}
