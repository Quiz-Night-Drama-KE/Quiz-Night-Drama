// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
const askForJson = vi.fn();
vi.mock("@/lib/ai/client", () => ({ askForJson: (...args: unknown[]) => askForJson(...args) }));
const withAiAllowance = vi.fn((_host: unknown, _org: unknown, _feature: unknown, run: () => unknown) => run());
vi.mock("@/lib/ai/usage", () => ({ withAiAllowance: (...args: [unknown, unknown, unknown, () => unknown]) => withAiAllowance(...args) }));
const getHost = vi.fn(async (): Promise<{ orgId: string } | null> => ({ orgId: "org" }));
vi.mock("@/lib/auth/host", () => ({ getHost: () => getHost() }));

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

  it("answers 401 when the host is signed out, without asking AI", async () => {
    getHost.mockResolvedValueOnce(null);
    const response = await post([{ text: "Capital of Kenya?", answer: "Nairobi", year: null }]);
    expect(response.status).toBe(401);
    expect(await response.json()).toEqual({ error: "You’ve been signed out. Log in again to import." });
    expect(askForJson).not.toHaveBeenCalled();
  });

  it("answers 429 with Retry-After when the AI allowance is used up, and logs nothing", async () => {
    const consoleError = vi.spyOn(console, "error");
    withAiAllowance.mockResolvedValueOnce({ error: "Your organization has used today’s AI allowance.", limited: true });
    const response = await post([{ text: "Capital of Kenya?", answer: "Nairobi", year: null }]);
    expect(response.status).toBe(429);
    expect(response.headers.get("Retry-After")).toBe("60");
    expect(await response.json()).toEqual({ error: "Your organization has used today’s AI allowance." });
    expect(consoleError).not.toHaveBeenCalled();
    consoleError.mockRestore();
  });
});
