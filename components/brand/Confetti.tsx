"use client";

import { useEffect } from "react";

/** The brand colours, read from the design tokens at run time: the canvas needs real colours, not var(). */
const TOKENS = ["--pink-500", "--indigo-700", "--butter-400", "--mint-400", "--cyan-500"];
const FALLBACK = ["#ff7ef6", "#1f20aa", "#f7c948", "#6fd3a6", "#00a4dd"];
const BURST_MS = 2200;

function brandColours(): string[] {
  const style = getComputedStyle(document.documentElement);
  return TOKENS.map((token, index) => style.getPropertyValue(token).trim() || FALLBACK[index]);
}

/**
 * Confetti for the winners, on a full-window canvas: a burst from the middle, then two side cannons
 * for a couple of seconds. The pieces spin, slow and drift like paper. Nothing for people who prefer
 * less motion. The library loads only when a winner is shown.
 */
export function Confetti() {
  useEffect(() => {
    let isActive = true;
    let frame = 0;
    let fire: ((options: object) => unknown) & { reset?: () => void } = () => undefined;
    void import("canvas-confetti").then(({ default: confetti }) => {
      if (!isActive) return;
      fire = confetti;
      const colors = brandColours();
      const shared = { colors, disableForReducedMotion: true, zIndex: 40, ticks: 260, scalar: 1.1 };
      confetti({ ...shared, particleCount: 140, spread: 90, startVelocity: 48, origin: { x: 0.5, y: 0.55 } });
      const end = Date.now() + BURST_MS;
      const cannons = () => {
        if (!isActive) return;
        confetti({ ...shared, particleCount: 4, angle: 60, spread: 55, origin: { x: 0, y: 0.7 } });
        confetti({ ...shared, particleCount: 4, angle: 120, spread: 55, origin: { x: 1, y: 0.7 } });
        if (Date.now() < end) frame = requestAnimationFrame(cannons);
      };
      frame = requestAnimationFrame(cannons);
    });
    return () => {
      isActive = false;
      cancelAnimationFrame(frame);
      // Decoration only: where there's no canvas to draw on (tests, some old browsers) clearing up throws, and that mustn't break the screen.
      try {
        fire.reset?.();
      } catch {}
    };
  }, []);
  return null;
}
