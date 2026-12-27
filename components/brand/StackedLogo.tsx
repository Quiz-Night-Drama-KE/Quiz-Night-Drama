import { cn } from "@/lib/utils";
import { DiamondMark } from "./DiamondMark";
import { LOGO_GRADIENT, LogoName, type LogoTone } from "./LogoName";

type StackedLogoProps = {
  /** "white" is for dark backgrounds, where the colour gradient doesn't read. */
  tone?: LogoTone;
  /** Size it with a text size: the diamond, name and "DRAMA" scale with it. */
  className?: string;
};

/**
 * The client's full QuizNight Drama logo as they drew it: the diamond over "QuizNight", "DRAMA" between two rules.
 * Vector diamond, traced lettering and live text, so it's sharp at any size. For places with room (sign-in pages): when it's
 * small, "DRAMA" stops being readable; use Wordmark there.
 */
export function StackedLogo({ tone = "colour", className }: Readonly<StackedLogoProps>) {
  const isWhite = tone === "white";
  const isInk = tone === "ink";
  const rule = cn("h-px flex-1", isWhite ? "bg-white/50" : isInk ? "bg-ink-900/40" : "bg-[#bdaaee]");
  // Proportions measured from the client's artwork, in units of the name's height (1.15em here).
  return (
    <span role="img" aria-label="Quiz Night Drama" className={cn("inline-grid justify-items-center", className)}>
      <DiamondMark tone={tone === "colour" ? "gradient" : "current"} className={cn("h-[1.63em] w-auto", isWhite && "text-white", isInk && "text-ink-900")} />
      <LogoName tone={tone} className="mt-[0.2em] h-[1.15em]" />
      <span aria-hidden className="mt-[0.16em] flex w-[94%] items-center gap-[0.35em]">
        <span className={rule} />
        <span
          className={cn("font-wordmark text-[0.31em] leading-none font-medium tracking-[0.06em]", isWhite ? "text-white" : isInk ? "text-ink-900" : "bg-clip-text text-transparent")}
          style={tone === "colour" ? { backgroundImage: LOGO_GRADIENT } : undefined}
        >
          DRAMA
        </span>
        <span className={rule} />
      </span>
    </span>
  );
}
