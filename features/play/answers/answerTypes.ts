import type { CurrentQuestion } from "@/lib/live/playerView";

export type AnswerProps = { question: CurrentQuestion; onSave: (value: string | string[]) => void; disabled?: boolean };

export const LETTERS = "ABCD";

/**
 * Each option letter keeps one brand colour: its leading tile always, the whole row once picked.
 * Every pair passes AA (white on indigo-700 and cyan-700, indigo-700 on pink-500, ink-900 on butter-400).
 */
export const OPTION_TONES = [
  { tile: "bg-indigo-700 text-white", row: "data-pressed:bg-indigo-700 data-pressed:text-white" },
  { tile: "bg-pink-500 text-indigo-700", row: "data-pressed:bg-pink-500 data-pressed:text-indigo-700" },
  { tile: "bg-cyan-700 text-white", row: "data-pressed:bg-cyan-700 data-pressed:text-white" },
  { tile: "bg-butter-400 text-ink-900", row: "data-pressed:bg-butter-400 data-pressed:text-ink-900" },
] as const;

export const optionTone = (index: number) => OPTION_TONES[((index % OPTION_TONES.length) + OPTION_TONES.length) % OPTION_TONES.length];

/** A choice as it's read out: "B. Nairobi". */
export const optionLabel = (index: number, option: string) => `${LETTERS[index]}. ${option}`;
