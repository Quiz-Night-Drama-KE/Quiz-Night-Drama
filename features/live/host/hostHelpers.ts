import type { GameAnswer } from "../queries";

/** Formats a PIN in two halves, "482 913". (lib/live/pin is server-only.) */
export const formatPin = (pin: string) => `${pin.slice(0, 3)} ${pin.slice(3)}`;

/** A team's stored answer as text, or "(blank)". */
export function answerText(payload: unknown): string {
  const value = (payload as { value?: unknown } | null)?.value;
  // Music answers are [song, artist] with "" for a part left blank or not asked.
  if (Array.isArray(value)) return value.some(Boolean) ? value.filter(Boolean).join(", ") : "(blank)";
  return typeof value === "string" && value ? value : "(blank)";
}

export type AnswerOf = (teamId: string, questionId: string) => GameAnswer | undefined;
export type RunAction = (action: () => Promise<{ error?: string }>) => void;

export const plural = (count: number) => (count === 1 ? "" : "s");
