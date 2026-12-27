/**
 * The phones' look, as on the rest of the app: a white card with an ink outline and ink lift,
 * pink pills with ink text, and the display face for the big moments.
 */
export const stageCard =
  "rounded-3xl border-(length:--outline-width) border-ink-900 bg-white shadow-[0_var(--lift)_0_var(--ink-900)] mb-(--lift)";

export const phasePill =
  "w-fit rounded-pill bg-pink-500 px-4 py-1.5 font-display text-base font-extrabold text-ink-900";

export const display = "font-display font-extrabold leading-[1.1] tracking-[-0.02em]";

/** A short buzz when the phone supports it, so a team feels the tap land in a loud room. */
export function buzz(pattern: number | number[] = 30): void {
  if (typeof navigator !== "undefined") navigator.vibrate?.(pattern);
}
