import { describe, expect, it } from "vitest";
import { isMarkedCorrect, pointsFor } from "./marks";

const auto = (autoCorrect: boolean | null) => ({ autoCorrect, override: null });

describe("pointsFor", () => {
  it("scores nothing for a missing or unmarked answer", () => {
    expect(pointsFor(undefined)).toBe(0);
    expect(pointsFor(auto(null))).toBe(0);
  });

  it("lets the host's zero points beat a right override and automatic points", () => {
    expect(pointsFor({ autoCorrect: true, override: true, autoPoints: 2, overridePoints: 0, maxPoints: 2 })).toBe(0);
  });

  it("lets the host's wrong take all points away, and right give the question's full worth", () => {
    expect(pointsFor({ autoCorrect: true, override: false, autoPoints: 2, maxPoints: 2 })).toBe(0);
    expect(pointsFor({ autoCorrect: false, override: true, autoPoints: 1, maxPoints: 2 })).toBe(2);
  });

  it("keeps automatic points of zero rather than falling back to the right flag", () => {
    expect(pointsFor({ autoCorrect: true, override: null, autoPoints: 0 })).toBe(0);
  });
});

describe("isMarkedCorrect", () => {
  it("needs every point the question is worth", () => {
    expect(isMarkedCorrect(undefined)).toBe(false);
    expect(isMarkedCorrect({ autoCorrect: false, override: null, autoPoints: 1, maxPoints: 2 })).toBe(false);
    expect(isMarkedCorrect({ autoCorrect: true, override: null, autoPoints: 2, maxPoints: 2 })).toBe(true);
  });
});
