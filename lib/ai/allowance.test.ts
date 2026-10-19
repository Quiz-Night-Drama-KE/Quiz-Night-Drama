import { describe, expect, it } from "vitest";
import { summarizeAllowance } from "./allowance";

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
