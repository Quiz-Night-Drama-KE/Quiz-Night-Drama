import { describe, expect, it } from "vitest";
import { type AiCheck, isAlreadyChecked, questionFingerprint } from "./aiCheck";

const question = { type: "typeanswer", text: "Capital of Kenya?", answer: "Nairobi", alts: [] };
const check = (overrides: Partial<AiCheck> = {}): AiCheck => ({ verdict: "ok", note: "", suggest: "", by: "checker", promptVersion: "v1", fingerprint: questionFingerprint(question), ...overrides });

describe("isAlreadyChecked", () => {
  it("reuses a checker verdict for the same question and prompt", () => {
    expect(isAlreadyChecked(check(), questionFingerprint(question), "v1")).toBe(true);
  });

  it("checks again when the question, the prompt or the source changed", () => {
    expect(isAlreadyChecked(check(), questionFingerprint({ ...question, answer: "Mombasa" }), "v1")).toBe(false);
    expect(isAlreadyChecked(check(), questionFingerprint(question), "v2")).toBe(false);
    expect(isAlreadyChecked(check({ by: "writer" }), questionFingerprint(question), "v1")).toBe(false);
    expect(isAlreadyChecked(null, questionFingerprint(question), "v1")).toBe(false);
  });
});
