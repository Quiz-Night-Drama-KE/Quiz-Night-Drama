import type { CSSProperties } from "react";

const COLOURS = ["var(--pink-500)", "var(--indigo-700)", "var(--cyan-500)", "var(--butter-400)", "var(--mint-400)"];

/** Fixed positions, so server and client draw the same pieces. */
const PIECES = Array.from({ length: 28 }, (_, index) => ({
  left: `${(index * 37) % 100}%`,
  delay: `${((index * 7) % 20) / 10}s`,
  duration: `${2.6 + ((index * 3) % 10) / 10}s`,
  colour: COLOURS[index % COLOURS.length],
  tilt: `${(index * 53) % 360}deg`,
  wide: index % 3 === 0,
}));

/**
 * A short CSS-only confetti fall for the winners, over its parent (which needs `relative overflow-hidden`).
 * Hidden entirely for people who prefer less motion.
 */
export function Confetti() {
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 hidden overflow-hidden motion-safe:block">
      <style>{`@keyframes play-confetti-fall { 0% { transform: translateY(-2rem) rotate(var(--tilt)); opacity: 1; } 100% { transform: translateY(28rem) rotate(calc(var(--tilt) + 540deg)); opacity: 0; } }`}</style>
      {PIECES.map((piece, index) => (
        <span
          key={index}
          className="absolute top-0 block rounded-[2px]"
          style={
            {
              left: piece.left,
              width: piece.wide ? "0.7rem" : "0.45rem",
              height: piece.wide ? "0.4rem" : "0.8rem",
              background: piece.colour,
              "--tilt": piece.tilt,
              animation: `play-confetti-fall ${piece.duration} cubic-bezier(0.2, 0.6, 0.4, 1) ${piece.delay} 2 both`,
            } as CSSProperties
          }
        />
      ))}
    </div>
  );
}
