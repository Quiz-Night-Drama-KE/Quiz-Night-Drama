import { cn } from "@/lib/utils";
import { DiamondMark } from "./DiamondMark";
import { LogoName, type LogoTone } from "./LogoName";

const SIZES = {
  /** Signed-in app header: a little quieter, so the navigation leads. */
  sm: "text-[1.3rem] min-[860px]:text-[1.5rem]",
  /** App header. */
  md: "text-[1.5rem] min-[860px]:text-[1.8rem]",
};

type WordmarkProps = {
  size?: keyof typeof SIZES;
  /** "colour" on light backgrounds; "white" on dark ones (such as the venue screen's ink), where the gradient doesn't read. */
  tone?: LogoTone;
  className?: string;
};

/**
 * The client's logo on one line, for headers: the diamond, "QuizNight", a thin rule, then "DRAMA".
 * In the full logo "DRAMA" sits small under the name, too small to read at header size, so here it's
 * set beside it. Where there's room, use StackedLogo. Vector and traced, with live text, so it's sharp at any size.
 * Size it with a text size (or `size`): everything scales with the font size.
 */
export function Wordmark({ size = "md", tone = "colour", className }: Readonly<WordmarkProps>) {
  const isWhite = tone === "white";
  const isInk = tone === "ink";
  return (
    <span
      role="img"
      aria-label="Quiz Night Drama"
      className={cn("inline-flex shrink-0 items-center gap-[0.35em]", SIZES[size], className)}
    >
      <DiamondMark tone={tone === "colour" ? "gradient" : "current"} className={cn("h-[1.6em] w-auto", isWhite && "text-white", isInk && "text-ink-900")} />
      <LogoName tone={tone} className="h-[1.05em]" />
      <span aria-hidden className={cn("h-[1em] w-px", isWhite ? "bg-white/40" : isInk ? "bg-ink-900/30" : "bg-indigo-200")} />
      <span
        aria-hidden
        className={cn("font-wordmark text-[0.42em] font-medium tracking-[0.32em]", isWhite ? "text-white" : isInk ? "text-ink-900" : "text-[#7f5ff3]")}
      >
        DRAMA
      </span>
    </span>
  );
}
