// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
const askForJson = vi.fn();
vi.mock("@/lib/ai/client", () => ({ askForJson: (...args: unknown[]) => askForJson(...args) }));
vi.mock("@/lib/ai/usage", () => ({ withAiAllowance: (_host: unknown, _org: unknown, _feature: unknown, run: () => unknown) => run() }));
vi.mock("@/lib/auth/host", () => ({ getHost: async () => ({ orgId: "org" }) }));

const { POST } = await import("@/app/api/import/freshness/route");

const post = (body: unknown) => POST(new Request("http://localhost/api/import/freshness", { method: "POST", body: JSON.stringify(body) }));

describe("POST /api/import/freshness", () => {
  beforeEach(() => askForJson.mockReset());

  it("returns a reason for each flagged question and null for the rest", async () => {
    askForJson.mockResolvedValue({ data: { dated: [{ n: 2, reason: "  Records   get broken. " }, { n: 9, reason: "ignored" }] } });
    const response = await post([
      { text: "Capital of Kenya?", answer: "Nairobi", year: "2020" },
      { text: "Marathon world record holder?", answer: "Kelvin Kiptum", year: "2020" },
    ]);
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ reasons: [null, "Records get broken."] });
  });

  it("rejects a body that isn't a list of questions", async () => {
    const response = await post({ text: "nope" });
    expect(response.status).toBe(400);
    expect(askForJson).not.toHaveBeenCalled();
  });

  it("reports and logs an AI failure", async () => {
    const consoleError = vi.spyOn(console, "error").mockImplementation(() => {});
    askForJson.mockResolvedValue({ error: "AI is busy." });
    const response = await post([{ text: "Capital of Kenya?", answer: "Nairobi", year: null }]);
    expect(response.status).toBe(502);
    expect(await response.json()).toEqual({ error: "AI is busy." });
    expect(consoleError).toHaveBeenCalledWith("Import out-of-date check failed", "AI is busy.");
    consoleError.mockRestore();
  });
});
