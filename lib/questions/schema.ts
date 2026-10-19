import { z } from "zod";

const text = z.string().trim();
const options = z.array(text).length(4);

/** A complete question as the app works with it. Validated at every boundary (forms, storage, AI). */
export const questionSchema = z.discriminatedUnion("type", [
  z.object({ type: z.literal("button"), text, options, answer: text }),
  z.object({ type: z.literal("checkbox"), text, options, answers: z.array(text).min(1).max(3) }),
  z.object({ type: z.literal("reorder"), text, items: z.array(text).min(2).max(4) }),
  z.object({
    type: z.literal("range"),
    text,
    value: z.number().finite(),
    min: z.number().finite(),
    max: z.number().finite(),
    unit: text.optional(),
  }),
  z.object({ type: z.literal("typeanswer"), text, answer: text, alts: z.array(text) }),
  z.object({
    type: z.literal("info"),
    text,
    body: z.string(),
    image: z.string().regex(/^[0-9a-f-]{36}\/[0-9a-f-]{36}\.(jpg|png|webp)$/).optional(),
    checkin: z.object({ on: z.boolean(), options: z.array(text).max(4) }).optional(),
  }),
]);
