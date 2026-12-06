import { afterEach, describe, expect, it, vi } from "vitest";
import { z } from "zod";

vi.mock("server-only", () => ({}));

describe("AI client without GEMINI_API_KEY", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.resetModules();
  });

  it("can be imported, so the production build doesn't need the key", async () => {
    vi.stubEnv("GEMINI_API_KEY", "");
    await expect(import("./client")).resolves.toHaveProperty("askForJson");
  });

  it("returns a message instead of throwing when AI is used", async () => {
    vi.stubEnv("GEMINI_API_KEY", "");
    const consoleError = vi.spyOn(console, "error").mockImplementation(() => {});
    const { askForJson } = await import("./client");
    const result = await askForJson(z.object({ ok: z.boolean() }), "hi");
    expect(result).toEqual({ error: "AI isn’t available right now. Try again, or carry on by hand." });
    expect(consoleError).toHaveBeenCalledWith("AI request failed", expect.any(Error));
    consoleError.mockClear();
  });
});

describe("askForJson with web search", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.doUnmock("@google/genai");
    vi.resetModules();
  });

  async function clientReturning(chunks: unknown[]) {
    const generateContent = vi.fn().mockResolvedValue({
      modelVersion: "m",
      usageMetadata: { promptTokenCount: 1, candidatesTokenCount: 1 },
      text: JSON.stringify({ ok: true }),
      candidates: [{ finishReason: "STOP", groundingMetadata: { groundingChunks: chunks } }],
    });
    vi.doMock("@google/genai", () => {
      class GoogleGenAI {
        models = { generateContent };
      }
      return { GoogleGenAI, ApiError: class extends Error {}, ThinkingLevel: { LOW: "LOW", MEDIUM: "MEDIUM" } };
    });
    vi.stubEnv("GEMINI_API_KEY", "test-key");
    const { askForJson } = await import("./client");
    return { askForJson, generateContent };
  }

  it("sends the search tool and returns the pages it cited, once each", async () => {
    const page = (uri: string, title: string) => ({ web: { uri, title } });
    const { askForJson, generateContent } = await clientReturning([page("https://example.org/a", "Page A"), page("https://example.org/a", "Page A"), page("javascript:alert(1)", "Bad")]);
    const result = await askForJson(z.object({ ok: z.boolean() }), "who?", "fast", { webSearch: true });

    expect(generateContent.mock.calls[0][0].config).toMatchObject({ tools: [{ googleSearch: {} }], responseMimeType: "application/json" });
    expect(result).toMatchObject({ data: { ok: true }, usage: { model: "m", inputTokens: 1, outputTokens: 1 }, sources: [{ title: "Page A", url: "https://example.org/a" }] });
  });

  it("rejects an answer that doesn't match the schema", async () => {
    const { askForJson } = await clientReturning([]);
    const result = await askForJson(z.object({ ok: z.string() }), "hi", "fast");
    expect(result).toMatchObject({ error: "AI didn’t return a usable answer. Try again." });
  });

  it("doesn't search unless asked", async () => {
    const { askForJson, generateContent } = await clientReturning([]);
    const result = await askForJson(z.object({ ok: z.boolean() }), "hi", "fast");
    expect(generateContent.mock.calls[0][0].config).not.toHaveProperty("tools");
    expect(result).not.toHaveProperty("sources");
  });
});
