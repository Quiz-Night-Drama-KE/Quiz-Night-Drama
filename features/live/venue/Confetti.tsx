import type { CSSProperties } from "react";
import styles from "./finale.module.css";

const COLOURS = ["var(--pink-500)", "var(--indigo-700)", "var(--color-outline)", "var(--butter-400)", "var(--mint-400)", "var(--cyan-500)"];
const PIECES = 48;

/** A pseudo-random but stable spread, so the burst looks the same on every render. */
const spread = (index: number, salt: number) => ((index * 37 + salt * 53) % 100) / 100;

/** A CSS-only burst of falling confetti over the whole screen. Hidden with reduced motion. */
export function Confetti() {
  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 z-10 overflow-hidden">
      {Array.from({ length: PIECES }, (_, index) => (
        <span
          key={index}
          className={styles.confetti}
          style={
            {
              left: `${spread(index, 1) * 100}%`,
              width: `${8 + spread(index, 2) * 8}px`,
              height: `${12 + spread(index, 3) * 10}px`,
              background: COLOURS[index % COLOURS.length],
              "--drift": `${(spread(index, 4) - 0.5) * 30}vw`,
              "--fall": `${2.6 + spread(index, 5) * 2}s`,
              "--delay": `${spread(index, 6) * 0.9}s`,
            } as CSSProperties
          }
        />
      ))}
    </div>
  );
}
