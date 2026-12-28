import "server-only";

import { ApiError, GoogleGenAI, ThinkingLevel, type GroundingChunk } from "@google/genai";
import { z } from "zod";
import { SYSTEM_PROMPT } from "./prompts";

export const MODEL = process.env.GEMINI_MODEL || "gemini-3.8-flash";

export type AiTier = "standard" | "fast";
const TIERS: Record<AiTier, { model: string; thinkingLevel: ThinkingLevel }> = {
  standard: { model: MODEL, thinkingLevel: ThinkingLevel.MEDIUM },
  fast: { model: process.env.GEMINI_FAST_MODEL || MODEL, thinkingLevel: ThinkingLevel.LOW },
};

let client: GoogleGenAI | undefined;
function getClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) throw new Error("GEMINI_API_KEY is not set");
  client ??= new GoogleGenAI({ apiKey, httpOptions: { timeout: 120_000 } });
  return client;
}

export type AiUsage = { model: string; inputTokens: number; outputTokens: number };

export type AiSource = { title: string; url: string };

export type AiResult<T> = ({ data: T } | { error: string; limited?: boolean }) & { usage?: AiUsage; sources?: AiSource[] };

export type AskOptions = {
  webSearch?: boolean;
};

function citedSources(chunks: GroundingChunk[] = []): AiSource[] {
  const sources = new Map<string, AiSource>();
  for (const { web } of chunks) {
    if (web?.uri && /^https?:\/\//.test(web.uri)) sources.set(web.uri, { title: web.title || web.uri, url: web.uri });
  }
  return [...sources.values()];
}

const BLOCKED = new Set(["SAFETY", "PROHIBITED_CONTENT", "BLOCKLIST", "SPII", "RECITATION"]);

export async function askForJson<Schema extends z.ZodType>(
  schema: Schema,
  prompt: string,
  tier: AiTier = "standard",
  options: AskOptions = {},
): Promise<AiResult<z.infer<Schema>>> {
  const { model, thinkingLevel } = TIERS[tier];
  try {
    const response = await getClient().models.generateContent({
      model,
      contents: prompt,
      config: {
        systemInstruction: SYSTEM_PROMPT,
        thinkingConfig: { thinkingLevel },
        responseMimeType: "application/json",
        responseJsonSchema: z.toJSONSchema(schema),
        ...(options.webSearch ? { tools: [{ googleSearch: {} }] } : {}),
      },
    });

    const usage: AiUsage = {
      model: response.modelVersion ?? model,
      inputTokens: response.usageMetadata?.promptTokenCount ?? 0,
      outputTokens: (response.usageMetadata?.candidatesTokenCount ?? 0) + (response.usageMetadata?.thoughtsTokenCount ?? 0),
    };
    const candidate = response.candidates?.[0];
    if (response.promptFeedback?.blockReason || (candidate?.finishReason && BLOCKED.has(candidate.finishReason))) {
      return { error: "AI couldn’t help with this one. Try rewording it, or write it yourself.", usage };
    }
    let parsed: z.ZodSafeParseResult<z.infer<Schema>> | undefined;
    try {
      parsed = response.text ? schema.safeParse(JSON.parse(response.text)) : undefined;
    } catch {
      parsed = undefined;
    }
    if (!parsed?.success) {
      return { error: "AI didn’t return a usable answer. Try again.", usage };
    }
    const sources = options.webSearch ? citedSources(candidate?.groundingMetadata?.groundingChunks) : [];
    return { data: parsed.data, usage, ...(sources.length ? { sources } : {}) };
  } catch (error) {
    if (error instanceof ApiError && error.status === 429) {
      console.error("Gemini rate limit or quota", error.message);
      return { error: "AI is busy right now. Wait a minute and try again." };
    }
    if (error instanceof ApiError && (error.status === 401 || error.status === 403 || (error.status === 400 && /API key/i.test(error.message)))) {
      console.error("Gemini credentials were rejected", error.status);
      return { error: "AI isn’t set up correctly. Ask whoever runs Quiz Night Drama to check the API key." };
    }
    if (error instanceof ApiError) {
      console.error("Gemini API error", error.status, error.message);
      return { error: "AI isn’t available right now. Try again, or carry on by hand." };
    }
    console.error("AI request failed", error);
    return { error: "AI isn’t available right now. Try again, or carry on by hand." };
  }
}
