// @vitest-environment node
import { describe, expect, it, vi } from "vitest";
import type { Host } from "@/lib/auth/host";

vi.mock("server-only", () => ({}));
vi.mock("@/lib/ai/client", () => ({ askForJson: vi.fn(async () => ({ error: "AI is busy." })) }));
vi.mock("@/lib/ai/usage", () => ({ withAiAllowance: vi.fn(async (_h: unknown, _o: unknown, _f: unknown, run: () => unknown) => run()) }));

const { catchUpQuestions } = await import("./topicTagging");

function hostWithLeftovers() {
  const lookups = { count: 0 };
  const query: Record<string, unknown> = {};
  for (const method of ["select", "eq", "neq", "is", "not", "in", "order", "limit"]) query[method] = () => query;
  query.then = (resolve: (value: unknown) => void) => {
    lookups.count++;
    resolve({ data: [{ id: "q", type: "typeanswer", text: "?", body: null, options: null, answer: { value: "x", alts: [] }, nights: null, topic: null }], error: null });
  };
  return { host: { orgId: "org", supabase: { from: () => query } } as unknown as Host, lookups };
}

describe("catchUpQuestions", () => {
  it("runs once per organization at a time, so page loads don't start a second one", async () => {
    const { host, lookups } = hostWithLeftovers();
    const consoleError = vi.spyOn(console, "error").mockImplementation(() => {});
    await Promise.all([catchUpQuestions(host), catchUpQuestions(host)]);
    const afterBoth = lookups.count;
    await catchUpQuestions(host);
    expect(lookups.count - afterBoth).toBe(afterBoth);
    expect(consoleError).toHaveBeenCalledWith("Couldn't sort questions into topics", "AI is busy.");
    consoleError.mockRestore();
  });
});
