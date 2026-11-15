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
