import { act, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { estimatedPercent, expectedCheckMs, FreshnessProgress } from "./FreshnessProgress";

describe("estimatedPercent", () => {
  it("climbs steadily to 90% over the expected time, then creeps without reaching 100%", () => {
    expect(estimatedPercent(0, 10000)).toBe(0);
    expect(estimatedPercent(5000, 10000)).toBe(45);
    expect(estimatedPercent(10000, 10000)).toBe(90);
    expect(estimatedPercent(60000, 10000)).toBeLessThan(100);
  });

  it("expects about 15 seconds for 50 questions", () => {
    expect(expectedCheckMs(50)).toBe(15500);
  });
});

describe("FreshnessProgress", () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it("shows a progress bar that fills as time passes", () => {
    render(<FreshnessProgress questionCount={50} />);
    expect(screen.getByText("AI is checking 50 questions for out-of-date answers")).toBeInTheDocument();
    const bar = screen.getByRole("progressbar", { name: "Out-of-date check" });
    expect(bar).toHaveAttribute("aria-valuenow", "0");
    act(() => vi.advanceTimersByTime(7800));
    expect(Number(bar.getAttribute("aria-valuenow"))).toBeGreaterThan(40);
  });
});
