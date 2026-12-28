import type { CurrentQuestion } from "@/lib/live/playerView";

export type AnswerProps = { question: CurrentQuestion; onSave: (value: string | string[]) => void; disabled?: boolean };

export const LETTERS = "ABCD";

export const OPTION_TONES = [
  { tile: "bg-indigo-700 text-white", row: "data-pressed:bg-indigo-700 data-pressed:text-white" },
  { tile: "bg-pink-500 text-ink-900", row: "data-pressed:bg-pink-500 data-pressed:text-ink-900" },
  { tile: "bg-cyan-700 text-white", row: "data-pressed:bg-cyan-700 data-pressed:text-white" },
  { tile: "bg-butter-400 text-ink-900", row: "data-pressed:bg-butter-400 data-pressed:text-ink-900" },
] as const;

export const optionTone = (index: number) => OPTION_TONES[((index % OPTION_TONES.length) + OPTION_TONES.length) % OPTION_TONES.length];

export const optionLabel = (index: number, option: string) => `${LETTERS[index]}. ${option}`;
