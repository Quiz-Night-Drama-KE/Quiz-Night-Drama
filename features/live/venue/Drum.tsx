import type { CSSProperties } from "react";
import { cn } from "@/lib/utils";
import styles from "./finale.module.css";

/**
 * A snare drum with two sticks, drawn in the brand's ink outline and pink and indigo fills.
 * While it plays the sticks alternate and the body shakes, faster as `beatMs` shrinks; with
 * reduced motion it stands still, sticks raised.
 */
export function Drum({ beatMs = 180, className }: Readonly<{ beatMs?: number; className?: string }>) {
  const ink = "var(--color-outline)";
  return (
    <svg viewBox="0 0 200 170" aria-hidden className={cn("overflow-visible", className)} style={{ "--beat": `${beatMs}ms` } as CSSProperties}>
      <g className={styles.drumBody}>
        {/* Shell: a pink cylinder between two indigo hoops. */}
        <path d="M30 78 V132 A70 20 0 0 0 170 132 V78" fill="var(--pink-500)" stroke={ink} strokeWidth="5" strokeLinejoin="round" />
        {/* Tension rods down the shell. */}
        {[52, 82, 118, 148].map((x) => (
          <line key={x} x1={x} y1="94" x2={x} y2="146" stroke={ink} strokeWidth="4" strokeLinecap="round" />
        ))}
        <path d="M30 130 A70 20 0 0 0 170 130" fill="none" stroke="var(--indigo-700)" strokeWidth="9" />
        <path d="M30 132 A70 20 0 0 0 170 132" fill="none" stroke={ink} strokeWidth="5" />
        {/* The drum head, white with an indigo hoop. */}
        <ellipse cx="100" cy="78" rx="70" ry="20" fill="white" stroke="var(--indigo-700)" strokeWidth="9" />
        <ellipse cx="100" cy="78" rx="70" ry="20" fill="none" stroke={ink} strokeWidth="5" />
      </g>
      {/* Sticks: handle at the outer top, tip on the head. */}
      <g className={styles.stickLeft}>
        <line x1="22" y1="8" x2="88" y2="70" stroke={ink} strokeWidth="11" strokeLinecap="round" />
        <line x1="22" y1="8" x2="88" y2="70" stroke="var(--indigo-700)" strokeWidth="5" strokeLinecap="round" />
        <circle cx="88" cy="70" r="6" fill="white" stroke={ink} strokeWidth="4" />
      </g>
      <g className={styles.stickRight}>
        <line x1="178" y1="8" x2="112" y2="70" stroke={ink} strokeWidth="11" strokeLinecap="round" />
        <line x1="178" y1="8" x2="112" y2="70" stroke="var(--indigo-700)" strokeWidth="5" strokeLinecap="round" />
        <circle cx="112" cy="70" r="6" fill="white" stroke={ink} strokeWidth="4" />
      </g>
    </svg>
  );
}
