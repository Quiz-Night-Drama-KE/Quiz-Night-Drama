import { z } from "zod";

const text = z.string().trim();
const options = z.array(text).length(4);
const trueFalseOptions = z.tuple([z.literal("True"), z.literal("False")]);
const musicPart = z.object({ answer: text.min(1), alts: z.array(text) });

export const MUSIC_CLIP_SECONDS = { min: 5, max: 10 } as const;

export const YOUTUBE_ID = /^[A-Za-z0-9_-]{11}$/;

export const questionSchema = z.discriminatedUnion("type", [
  z.object({ type: z.literal("button"), text, options: options.or(trueFalseOptions), answer: text }),
  z.object({ type: z.literal("checkbox"), text, options, answers: z.array(text).min(1).max(3) }),
  z.object({ type: z.literal("reorder"), text, items: z.array(text).min(2).max(4) }),
  z.object({
    type: z.literal("range"),
    text,
    value: z.number(),
    min: z.number(),
    max: z.number(),
    unit: text.optional(),
  }),
  z.object({ type: z.literal("typeanswer"), text, answer: text, alts: z.array(text) }),
  z.object({
    type: z.literal("music"),
    text,
    videoId: z.string().regex(YOUTUBE_ID).optional(),
    start: z.number().int().min(0).max(24 * 60 * 60),
    duration: z.number().int().min(MUSIC_CLIP_SECONDS.min).max(MUSIC_CLIP_SECONDS.max),
    song: musicPart.optional(),
    artist: musicPart.optional(),
  }),
]).refine((question) => question.type !== "music" || !!question.song || !!question.artist, {
  message: "A music question asks for the song, the artist, or both.",
});
