import { afterEach, describe, expect, it, vi } from "vitest";
import { z } from "zod";

vi.mock("server-only", () => ({}));

describe("AI client without OPENAI_API_KEY", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.resetModules();
  });

  it("can be imported, so the production build doesn't need the key", async () => {
    vi.stubEnv("OPENAI_API_KEY", "");
    await expect(import("./client")).resolves.toHaveProperty("askForJson");
  });

  it("returns a message instead of throwing when AI is used", async () => {
    vi.stubEnv("OPENAI_API_KEY", "");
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
    vi.doUnmock("openai");
    vi.resetModules();
  });

  async function clientReturning(output: unknown[]) {
    const parse = vi.fn().mockResolvedValue({ model: "m", status: "completed", usage: { input_tokens: 1, output_tokens: 1 }, output, output_parsed: { ok: true } });
    vi.doMock("openai", () => {
      class OpenAI {
        responses = { parse };
        static APIError = class extends Error {};
        static RateLimitError = class extends Error {};
        static AuthenticationError = class extends Error {};
        static PermissionDeniedError = class extends Error {};
      }
      return { default: OpenAI };
    });
    const { askForJson } = await import("./client");
    return { askForJson, parse };
  }

  it("sends the web search tool and returns the pages it cited, once each", async () => {
    const citation = (url: string, title: string) => ({ type: "url_citation", url, title, start_index: 0, end_index: 1 });
    const { askForJson, parse } = await clientReturning([
      { type: "web_search_call" },
      {
        type: "message",
        content: [{ type: "output_text", text: "{}", annotations: [citation("https://example.org/a", "Page A"), citation("https://example.org/a", "Page A"), citation("javascript:alert(1)", "Bad")] }],
      },
    ]);
    const result = await askForJson(z.object({ ok: z.boolean() }), "who?", "fast", { webSearch: true });

    expect(parse.mock.calls[0][0]).toMatchObject({ tools: [{ type: "web_search" }] });
    expect(result).toMatchObject({ data: { ok: true }, sources: [{ title: "Page A", url: "https://example.org/a" }] });
  });

  it("doesn't search unless asked", async () => {
    const { askForJson, parse } = await clientReturning([]);
    const result = await askForJson(z.object({ ok: z.boolean() }), "hi", "fast");
    expect(parse.mock.calls[0][0]).not.toHaveProperty("tools");
    expect(result).not.toHaveProperty("sources");
  });
});
