import { z } from "zod";
import { PLAYFUL_CHECKINS, WORKPLACE_CHECKINS } from "./checkinSets";

/**
 * "How's it going?" between rounds: one light check-in per break, with 4 answers. Unscored, just for
 * the room. Each night picks a tone for the built-in set, or none, and can write its own for any round.
 */
export const checkinSchema = z.object({
  question: z.string().trim().min(1, "Write a question.").max(200, "Keep the question under 200 characters."),
  answers: z.tuple([0, 1, 2, 3].map(() => z.string().trim().min(1, "Fill in all 4 answers.").max(80, "Keep each answer under 80 characters.")) as [z.ZodString, z.ZodString, z.ZodString, z.ZodString]),
});
export type Checkin = { question: string; answers: [string, string, string, string] };

export const CHECKIN_TONES = ["playful", "workplace", "none"] as const;
export type CheckinTone = (typeof CHECKIN_TONES)[number];
export const isCheckinTone = (value: unknown): value is CheckinTone => CHECKIN_TONES.includes(value as CheckinTone);

const SETS: Record<Exclude<CheckinTone, "none">, Checkin[]> = { playful: PLAYFUL_CHECKINS, workplace: WORKPLACE_CHECKINS };

/** A stored check-in, or null when there's none or it isn't valid. */
export function readCheckin(value: unknown): Checkin | null {
  const parsed = checkinSchema.safeParse(value);
  return parsed.success ? (parsed.data as Checkin) : null;
}

/** A stable shuffle of a set, from a seed: the same on every screen, different per night. */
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

/** The built-in check-in for a break: different for each break of a night (up to the set's size). */
export function builtInCheckin(tone: Exclude<CheckinTone, "none">, seed: string, roundIndex: number): Checkin {
  const set = SETS[tone];
  return set[orderFor(seed, set.length)[roundIndex % set.length]];
}

/**
 * The check-in after each of a night's rounds, in order: the round's own when it has one, otherwise
 * the tone's built-in one. All null when check-ins are off. Seeded by the night, so the night page's
 * preview is what Go live freezes onto the game.
 */
export function nightCheckins(nightId: string, tone: CheckinTone, customs: (Checkin | null)[]): (Checkin | null)[] {
  return customs.map((custom, index) => (tone === "none" ? null : (custom ?? builtInCheckin(tone, nightId, index))));
}

/** The check-in for a break of a game from before per-night check-ins: the playful set, seeded by the game. */
export function checkinFor(gameId: string, roundNumber: number): Checkin {
  return builtInCheckin("playful", gameId, roundNumber);
}

/**
 * The check-in for a game's break: its frozen list when it has one (null entry: none this break),
 * otherwise the playful set as before.
 */
export function gameCheckin(game: { id: string; checkins?: unknown }, roundNumber: number): Checkin | null {
  if (!Array.isArray(game.checkins)) return checkinFor(game.id, roundNumber);
  return readCheckin(game.checkins[roundNumber]);
}

export type CheckinTally = { question: string; answers: { text: string; count: number }[] };

/** A break's check-in with teams per answer (counts in answer order). */
export function checkinTally(checkin: Checkin, counts: number[]): CheckinTally {
  return { question: checkin.question, answers: checkin.answers.map((text, index) => ({ text, count: counts[index] ?? 0 })) };
}
