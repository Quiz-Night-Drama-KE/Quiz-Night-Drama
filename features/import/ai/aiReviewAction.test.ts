// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
const askForJson = vi.fn();
const withAiAllowance = vi.fn((_host: unknown, _org: unknown, _feature: unknown, run: () => unknown) => run());
vi.mock("@/lib/ai/client", () => ({ askForJson: (...args: unknown[]) => askForJson(...args) }));
vi.mock("@/lib/ai/usage", () => ({ withAiAllowance: (...args: [unknown, unknown, unknown, () => unknown]) => withAiAllowance(...args) }));
let host: { orgId: string } | null = { orgId: "org" };
vi.mock("@/lib/auth/host", () => ({ getHost: async () => host }));

const { reviewImportWithAi } = await import("./aiReviewAction");

const questions = [
  { type: "button" as const, text: "Capital of Kenya?", answer: "Mombasa", options: ["Mombasa", "Nairobi"] },
  { type: "typeanswer" as const, text: "Who sang Unbwogable?", answer: "Gidi Gidi Maji Maji", options: [] },
];

describe("reviewImportWithAi", () => {
  beforeEach(() => {
    askForJson.mockReset();
    withAiAllowance.mockClear();
    host = { orgId: "org" };
  });

  it("returns AI's findings per question, null where it skipped one, within the org's allowance", async () => {
    askForJson.mockResolvedValue({ data: { results: [{ n: 1, findings: [{ kind: "answer", note: " Nairobi is the capital. ", fixed_question: "", fixed_answer: "Nairobi" }] }] } });
    const result = await reviewImportWithAi({ questions, playedOn: "2020-04-18" });
    expect(result).toEqual({ results: [{ findings: [{ kind: "answer", note: "Nairobi is the capital.", fix: { answer: "Nairobi" } }] }, null] });
    expect(withAiAllowance).toHaveBeenCalledWith(host, "org", "check_answers", expect.any(Function));
    expect(askForJson.mock.calls[0][1]).toContain("Capital of Kenya?");
    expect(askForJson.mock.calls[0][2]).toBe("fast");
  });

  it("passes AI's error on", async () => {
    askForJson.mockResolvedValue({ error: "AI is busy right now." });
    expect(await reviewImportWithAi({ questions, playedOn: "" })).toEqual({ error: "AI is busy right now." });
  });

  it("rejects too many questions or a signed-out host without calling AI", async () => {
    const many = Array.from({ length: 21 }, () => questions[1]);
    expect(await reviewImportWithAi({ questions: many, playedOn: "" })).toEqual({ error: "These questions couldn’t be sent to AI." });
    host = null;
    expect(await reviewImportWithAi({ questions, playedOn: "" })).toEqual({ error: "You’ve been signed out. Log in again to import." });
    expect(askForJson).not.toHaveBeenCalled();
  });
});
