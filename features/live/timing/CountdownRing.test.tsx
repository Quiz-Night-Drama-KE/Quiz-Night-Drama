import { act, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { CountdownRing, QuestionClock, countdownTone } from "./CountdownRing";

describe("countdownTone", () => {
  it("is mint with plenty of time, butter in the last third, red in the last 5 seconds", () => {
    expect(countdownTone(30, 30)).toBe("plenty");
    expect(countdownTone(10, 30)).toBe("hurry");
    expect(countdownTone(5, 30)).toBe("last");
    expect(countdownTone(0, 30)).toBe("up");
  });
});

describe("CountdownRing", () => {
  it("shows the seconds left, and Time's up at zero", () => {
    const { rerender } = render(<CountdownRing remaining={12} total={30} />);
    expect(screen.getByRole("timer", { name: "12 seconds left" })).toHaveTextContent("12");
    rerender(<CountdownRing remaining={0} total={30} />);
    expect(screen.getByRole("timer", { name: "Time's up" })).toBeInTheDocument();
  });

  it("shows nothing when there's no clock", () => {
    render(<CountdownRing remaining={null} total={30} />);
    expect(screen.queryByRole("timer")).not.toBeInTheDocument();
  });
});

describe("QuestionClock", () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it("ticks down each second, stops at zero, and restarts for a new question", () => {
    const { rerender } = render(<QuestionClock secondsLeft={3} questionId="q1" total={30} />);
    act(() => vi.advanceTimersByTime(1000));
    expect(screen.getByRole("timer")).toHaveAccessibleName("2 seconds left");
    act(() => vi.advanceTimersByTime(5000));
    expect(screen.getByRole("timer")).toHaveAccessibleName("Time's up");
    rerender(<QuestionClock secondsLeft={30} questionId="q2" total={30} />);
    expect(screen.getByRole("timer")).toHaveAccessibleName("30 seconds left");
  });
});
