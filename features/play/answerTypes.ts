import type { CurrentQuestion } from "@/lib/live/playerView";

export type AnswerProps = { question: CurrentQuestion; onSave: (value: string | string[]) => void };

export const LETTERS = "ABCD";
