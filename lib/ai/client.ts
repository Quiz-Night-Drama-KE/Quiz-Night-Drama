import "server-only";

import OpenAI from "openai";
import { zodTextFormat } from "openai/helpers/zod";
import type { z } from "zod";
import { SYSTEM_PROMPT } from "./prompts";

/** Set OPENAI_MODEL in .env to use a different model. */
export const MODEL = process.env.OPENAI_MODEL ?? "gpt-5.5";

/**
 * Model tiers: "standard" writes whole rounds; "fast" handles short tasks (one field in the
 * editor, checking answers). Set OPENAI_FAST_MODEL to a cheaper model to cut costs; until
 * then both tiers use MODEL.
 */
export type AiTier = "standard" | "fast";
const TIERS: Record<AiTier, { model: string; effort: "low" | "medium" }> = {
  standard: { model: MODEL, effort: "medium" },
  fast: { model: process.env.OPENAI_FAST_MODEL || MODEL, effort: "low" },
};

// The key comes from OPENAI_API_KEY on the server; it never reaches the browser. Created on
// first use, so importing this module (e.g. during `next build`) doesn't need the key.
let client: OpenAI | undefined;
function getClient(): OpenAI {
  client ??= new OpenAI({ maxRetries: 2, timeout: 120_000 });
  return client;
}

/** What a request used, for the usage log. */
export type AiUsage = { model: string; inputTokens: number; outputTokens: number };

/** A web page AI cited after searching. */
export type AiSource = { title: string; url: string };

export type AiResult<T> = ({ data: T } | { error: string }) & { usage?: AiUsage; sources?: AiSource[] };

export type AskOptions = {
  /** Let the model search the web first, for facts newer than its training (today's title holders, records). Slower, and each search costs extra. */
  webSearch?: boolean;
};

/** The pages a web-searching answer cited, without duplicates. */
function citedSources(output: OpenAI.Responses.ResponseOutputItem[]): AiSource[] {
  const sources = new Map<string, AiSource>();
  for (const item of output) {
    if (item.type !== "message") continue;
    for (const part of item.content) {
      if (part.type !== "output_text") continue;
      for (const note of part.annotations) {
        if (note.type === "url_citation" && /^https?:\/\//.test(note.url)) sources.set(note.url, { title: note.title || note.url, url: note.url });
      }
    }
  }
  return [...sources.values()];
}

/**
 * Asks the model for JSON matching the schema (structured outputs), validated before
 * it's returned. Failures come back as a message the host can act on, never as a thrown error.
 */
export async function askForJson<Schema extends z.ZodType>(
  schema: Schema,
  prompt: string,
  tier: AiTier = "standard",
  options: AskOptions = {},
): Promise<AiResult<z.infer<Schema>>> {
  const { model, effort } = TIERS[tier];
  try {
    const response = await getClient().responses.parse({
      model,
      instructions: SYSTEM_PROMPT,
      input: prompt,
      reasoning: { effort },
      text: { format: zodTextFormat(schema, "result") },
      ...(options.webSearch ? { tools: [{ type: "web_search" as const }] } : {}),
    });

    const usage: AiUsage = {
      model: response.model,
      inputTokens: response.usage?.input_tokens ?? 0,
      outputTokens: response.usage?.output_tokens ?? 0,
    };
    const refused = response.output.some(
      (item) => item.type === "message" && item.content.some((part) => part.type === "refusal"),
    );
    if (refused) {
      return { error: "AI couldn’t help with this one. Try rewording it, or write it yourself.", usage };
    }
    if (response.status === "incomplete" || !response.output_parsed) {
      return { error: "AI didn’t return a usable answer. Try again.", usage };
    }
    const sources = options.webSearch ? citedSources(response.output) : [];
    return { data: response.output_parsed as z.infer<Schema>, usage, ...(sources.length ? { sources } : {}) };
  } catch (error) {
    if (error instanceof OpenAI.RateLimitError) {
      // 429 also covers an exhausted quota or billing limit.
      console.error("OpenAI rate limit or quota", error.code, error.message);
      return { error: "AI is busy right now. Wait a minute and try again." };
    }
    if (error instanceof OpenAI.AuthenticationError || error instanceof OpenAI.PermissionDeniedError) {
      console.error("OpenAI credentials were rejected", error.status);
      return { error: "AI isn’t set up correctly. Ask whoever runs Quiz Night Drama to check the API key." };
    }
    if (error instanceof OpenAI.APIError) {
      console.error("OpenAI API error", error.status, error.message);
      return { error: "AI isn’t available right now. Try again, or carry on by hand." };
    }
    console.error("AI request failed", error);
    return { error: "AI isn’t available right now. Try again, or carry on by hand." };
  }
}
