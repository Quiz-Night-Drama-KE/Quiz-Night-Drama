import { describe, expect, it } from "vitest";
import { largestZoomThatFits, SMALLEST_ZOOM } from "./largestZoomThatFits";

describe("largestZoomThatFits", () => {
  it("leaves content that already fits at full size", () => {
    expect(largestZoomThatFits(() => true)).toEqual({ zoom: 1, fits: true });
  });

  it("shrinks only as far as it needs to", () => {
    const { zoom, fits } = largestZoomThatFits((candidate) => candidate <= 0.85);
    expect(fits).toBe(true);
    expect(zoom).toBeLessThanOrEqual(0.85);
    expect(zoom).toBeGreaterThan(0.84);
  });

  it("stops at the smallest readable size when nothing fits", () => {
    expect(largestZoomThatFits(() => false)).toEqual({ zoom: SMALLEST_ZOOM, fits: false });
  });
});
