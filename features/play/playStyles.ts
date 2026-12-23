/**
 * The venue screen's look, carried to the phones: an ink outline with a pink lift,
 * pink pills with indigo text, and the display face for the big moments.
 */
export const stageCard =
  "rounded-lg border-(length:--outline-width) border-(--color-outline) bg-white shadow-[0_var(--lift)_0_var(--pink-500)] mb-(--lift)";

export const phasePill =
  "w-fit rounded-pill bg-pink-500 px-4 py-1.5 font-display text-base font-extrabold text-indigo-700";

export const display = "font-display font-extrabold leading-[1.1] tracking-[-0.02em]";

/** A short buzz when the phone supports it, so a team feels the tap land in a loud room. */
export function buzz(pattern: number | number[] = 30): void {
  if (typeof navigator !== "undefined") navigator.vibrate?.(pattern);
}
