import { useId } from "react";
import { cn } from "@/lib/utils";

export const DIAMOND_PANELS = [
  { x: 0, y: 0, width: 100, height: 20 },
  { x: 0, y: 20, width: 20, height: 80 },
  { x: 20, y: 80, width: 80, height: 20 },
  { x: 78, y: 20, width: 22, height: 60 },
  { x: 20, y: 20, width: 58, height: 20 },
  { x: 20, y: 40, width: 58, height: 40 },
] as const;

type DiamondMarkProps = {
  tone?: "gradient" | "current";
  className?: string;
  panelClassName?: string;
};

export function DiamondMark({ tone = "gradient", className, panelClassName }: Readonly<DiamondMarkProps>) {
  const gradientId = `diamond-${useId()}`;
  const stroke = tone === "gradient" ? `url(#${gradientId})` : "currentColor";
  return (
    <svg viewBox="-22 -22 144 144" aria-hidden className={cn("shrink-0", className)}>
      {tone === "gradient" && (
        <defs>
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
