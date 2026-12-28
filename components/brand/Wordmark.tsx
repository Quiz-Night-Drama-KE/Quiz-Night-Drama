import { cn } from "@/lib/utils";
import { DiamondMark } from "./DiamondMark";
import { LogoName, type LogoTone } from "./LogoName";

const SIZES = {
  sm: "text-[1.3rem] min-[860px]:text-[1.5rem]",
  md: "text-[1.5rem] min-[860px]:text-[1.8rem]",
};

type WordmarkProps = {
  size?: keyof typeof SIZES;
  tone?: LogoTone;
  className?: string;
};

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
        className={cn("font-wordmark text-[0.42em] font-medium tracking-[0.32em]", isWhite ? "text-white" : isInk ? "text-ink-900" : "text-[#6a48e0]")}
      >
        DRAMA
      </span>
    </span>
  );
}
