import { z } from "zod";
import { PLAYFUL_CHECKINS, WORKPLACE_CHECKINS } from "./checkinSets";

export const checkinSchema = z.object({
  question: z.string().trim().min(1, "Write a question.").max(200, "Keep the question under 200 characters."),
  answers: z.tuple([0, 1, 2, 3].map(() => z.string().trim().min(1, "Fill in all 4 answers.").max(80, "Keep each answer under 80 characters.")) as [z.ZodString, z.ZodString, z.ZodString, z.ZodString]),
});
export type Checkin = { question: string; answers: [string, string, string, string] };

export const CHECKIN_TONES = ["playful", "workplace", "none"] as const;
export type CheckinTone = (typeof CHECKIN_TONES)[number];
export const isCheckinTone = (value: unknown): value is CheckinTone => CHECKIN_TONES.includes(value as CheckinTone);

const SETS: Record<Exclude<CheckinTone, "none">, Checkin[]> = { playful: PLAYFUL_CHECKINS, workplace: WORKPLACE_CHECKINS };

export function readCheckin(value: unknown): Checkin | null {
  const parsed = checkinSchema.safeParse(value);
  return parsed.success ? (parsed.data as Checkin) : null;
}

function orderFor(seed: string, size: number): number[] {
  let state = 0;
  for (const character of seed) state = (state * 31 + character.charCodeAt(0)) >>> 0;
  const order = Array.from({ length: size }, (_, index) => index);
  for (let index = order.length - 1; index > 0; index--) {
    state = (state * 1103515245 + 12345) >>> 0;
    const other = state % (index + 1);
    [order[index], order[other]] = [order[other], order[index]];
  }
  return order;
}

export function builtInCheckin(tone: Exclude<CheckinTone, "none">, seed: string, roundIndex: number): Checkin {
  const set = SETS[tone];
  return set[orderFor(seed, set.length)[roundIndex % set.length]];
}

export function nightCheckins(nightId: string, tone: CheckinTone, customs: (Checkin | null)[]): (Checkin | null)[] {
  return customs.map((custom, index) => (tone === "none" ? null : (custom ?? builtInCheckin(tone, nightId, index))));
}

export function checkinFor(gameId: string, roundNumber: number): Checkin {
  return builtInCheckin("playful", gameId, roundNumber);
}

export function gameCheckin(game: { id: string; checkins?: unknown }, roundNumber: number): Checkin | null {
  if (!Array.isArray(game.checkins)) return checkinFor(game.id, roundNumber);
  return readCheckin(game.checkins[roundNumber]);
}

export type CheckinTally = { question: string; answers: { text: string; count: number }[] };

export function checkinTally(checkin: Checkin, counts: number[]): CheckinTally {
  return { question: checkin.question, answers: checkin.answers.map((text, index) => ({ text, count: counts[index] ?? 0 })) };
}
