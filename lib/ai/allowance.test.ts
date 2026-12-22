import { describe, expect, it } from "vitest";
import { summarizeAllowance, allowanceNote } from "./allowance";

describe("summarizeAllowance", () => {
  it("stays quiet under 80% used", () => {
    expect(summarizeAllowance(100, 300)).toEqual({ remaining: 200, roundFills: 40, tone: "quiet" });
  });

  it("warns from 80% used", () => {
    expect(summarizeAllowance(240, 300)).toEqual({ remaining: 60, roundFills: 12, tone: "warning" });
  });

  it("is used up at the limit, and never goes negative", () => {
    expect(summarizeAllowance(305, 300)).toEqual({ remaining: 0, roundFills: 0, tone: "danger" });
  });
});

describe("allowanceNote", () => {
  it("says nothing while plenty is left", () => {
    expect(allowanceNote(10, 100)).toBeNull();
  });

  it("warns how many rounds are left once it's running low", () => {
    expect(allowanceNote(80, 100)?.text).toMatch(/about \d+ more round/);
    expect(allowanceNote(80, 100)?.isUsedUp).toBe(false);
  });

  it("stops AI once it's used up", () => {
    expect(allowanceNote(100, 100)).toEqual({ text: expect.stringContaining("today’s limit"), isUsedUp: true });
  });
});
