import type { CurrentQuestion } from "@/lib/live/playerView";

export type AnswerProps = { question: CurrentQuestion; onSave: (value: string | string[]) => void; disabled?: boolean };

export const LETTERS = "ABCD";
