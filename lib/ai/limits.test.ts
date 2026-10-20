import { describe, expect, it } from "vitest";
import { AI_LIMIT_CODES, aiLimitMessage } from "./limits";

describe("aiLimitMessage", () => {
  it("explains the daily allowance and the per-minute limit", () => {
    expect(aiLimitMessage(AI_LIMIT_CODES.daily)).toContain("today’s AI allowance");
    expect(aiLimitMessage(AI_LIMIT_CODES.platform)).toContain("AI is busy across Quiz Night Drama");
    expect(aiLimitMessage(AI_LIMIT_CODES.perMinute)).toBe("You’re using AI very quickly. Wait a minute, then try again.");
  });

  it("explains a missing membership, and falls back for anything else", () => {
    expect(aiLimitMessage("42501")).toContain("don’t have access");
    expect(aiLimitMessage(undefined)).toBe("AI isn’t available right now. Try again, or carry on by hand.");
  });
});
