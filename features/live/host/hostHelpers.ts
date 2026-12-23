import type { GameAnswer, HostGame } from "../queries";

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

type ProgressGame = Pick<HostGame, "phase" | "currentRound" | "shown" | "rounds">;

/** Where the night is, for the line under the title: "Round 2 of 4: Music, question 3 of 10", and how far through. */
export function nightProgress(game: ProgressGame): { label: string; value: number; max: number } | null {
  const total = game.rounds.length;
  if (game.phase === "lobby" || !total) return null;
  if (game.phase === "final") return { label: `The break: all ${total} rounds played`, value: total, max: total };
  if (game.phase === "closed") return { label: `Quiz over: all ${total} rounds played`, value: total, max: total };
  const round = game.rounds.find((entry) => entry.number === game.currentRound);
  if (!round) return null;
  const where = `Round ${round.number + 1} of ${total}: ${round.topic}`;
  if (game.phase === "marking") return { label: `${where}, marked`, value: round.number + 1, max: total };
  const scored = round.questions.filter((item) => item.question.type !== "info");
  const asked = scored.filter((item) => item.position < game.shown).length;
  return { label: asked ? `${where}, question ${asked} of ${scored.length}` : where, value: round.number + (scored.length ? asked / scored.length : 0), max: total };
}
