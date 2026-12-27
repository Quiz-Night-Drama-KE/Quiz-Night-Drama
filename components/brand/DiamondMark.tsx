import { useId } from "react";
import { cn } from "@/lib/utils";

/**
 * The six panels of the client's diamond mark, on a 100×100 square that's turned 45°:
 * a band across the top, a column down each side, a band along the bottom, and two panels inside.
 * Neighbouring panels share their edges, so the mark reads as single lines, as in the logo.
 */
export const DIAMOND_PANELS = [
  { x: 0, y: 0, width: 100, height: 20 },
  { x: 0, y: 20, width: 20, height: 80 },
  { x: 20, y: 80, width: 80, height: 20 },
  { x: 78, y: 20, width: 22, height: 60 },
  { x: 20, y: 20, width: 58, height: 20 },
  { x: 20, y: 40, width: 58, height: 40 },
] as const;

type DiamondMarkProps = {
  /** "gradient" is the logo's blue to pink, for light backgrounds; "current" takes the text colour (white on ink). */
  tone?: "gradient" | "current";
  className?: string;
  /** Panel class, so a loader can animate each panel in turn. */
  panelClassName?: string;
};

/** The diamond from the client's QuizNight Drama logo, redrawn as a vector so it stays sharp at any size. Decorative. */
export function DiamondMark({ tone = "gradient", className, panelClassName }: Readonly<DiamondMarkProps>) {
  const gradientId = `diamond-${useId()}`;
  const stroke = tone === "gradient" ? `url(#${gradientId})` : "currentColor";
  return (
    <svg viewBox="-22 -22 144 144" aria-hidden className={cn("shrink-0", className)}>
      {tone === "gradient" && (
        <defs>
          {/* Top to bottom once the square is turned: blue at the top point, pink at the bottom. */}
          <linearGradient id={gradientId} gradientUnits="userSpaceOnUse" x1="50" y1="-21" x2="50" y2="121" gradientTransform="rotate(45 50 50)">
            <stop offset="0" stopColor="#4f6cf3" />
            <stop offset="0.55" stopColor="#a855f2" />
            <stop offset="1" stopColor="#f25cf0" />
          </linearGradient>
        </defs>
      )}
      <g transform="rotate(-45 50 50)" fill="none" stroke={stroke} strokeWidth={3} strokeLinejoin="round">
        {DIAMOND_PANELS.map((panel) => (
          <rect
            key={`${panel.x}-${panel.y}`}
            className={panelClassName}
            {...panel}
          />
        ))}
      </g>
    </svg>
  );
}
