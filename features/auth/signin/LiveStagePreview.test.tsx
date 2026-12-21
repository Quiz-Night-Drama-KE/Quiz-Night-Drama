import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { LiveStagePreview, PREVIEW_QUESTIONS } from "./LiveStagePreview";

describe("LiveStagePreview", () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it("moves to the next question on its own and wraps after the fifth", () => {
    render(<LiveStagePreview />);
    expect(screen.getByText(PREVIEW_QUESTIONS[0].text)).toBeInTheDocument();
    act(() => vi.advanceTimersByTime(6000));
    expect(screen.getByText(PREVIEW_QUESTIONS[1].text)).toBeInTheDocument();
    for (let step = 0; step < 4; step++) act(() => vi.advanceTimersByTime(6000));
    expect(screen.getByText(PREVIEW_QUESTIONS[0].text)).toBeInTheDocument();
  });

  it("counts teams answering up to the question's total", () => {
    render(<LiveStagePreview />);
    expect(screen.getByRole("progressbar")).toHaveAttribute("aria-valuenow", "5");
    for (let tick = 0; tick < 6; tick++) act(() => vi.advanceTimersByTime(900));
    expect(screen.getByText("9 of 12 teams have answered")).toBeInTheDocument();
  });

  it("has no Next question link", () => {
    render(<LiveStagePreview />);
    expect(screen.queryByRole("button", { name: /Next question/ })).not.toBeInTheDocument();
  });

  it("jumps to a question and reveals the answer, which holds the question", () => {
    render(<LiveStagePreview />);
    fireEvent.click(screen.getByRole("button", { name: "Question 5" }));
    expect(screen.getByText(PREVIEW_QUESTIONS[4].text)).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Reveal answer" }));
    expect(screen.getByText("Au")).toBeInTheDocument();
    act(() => vi.advanceTimersByTime(20000));
    expect(screen.getByText(PREVIEW_QUESTIONS[4].text)).toBeInTheDocument();
  });

  it("pauses while hovered", () => {
    render(<LiveStagePreview />);
    fireEvent.mouseEnter(screen.getByRole("region", { name: "Live night preview" }));
    act(() => vi.advanceTimersByTime(20000));
    expect(screen.getByText(PREVIEW_QUESTIONS[0].text)).toBeInTheDocument();
  });

  it("stays paused while hovered after a button inside loses focus", () => {
    render(<LiveStagePreview />);
    const region = screen.getByRole("region", { name: "Live night preview" });
    fireEvent.mouseEnter(region);
    const dot = screen.getByRole("button", { name: "Question 2" });
    fireEvent.focus(dot);
    fireEvent.click(dot);
    fireEvent.blur(dot);
    act(() => vi.advanceTimersByTime(20000));
    expect(screen.getByText(PREVIEW_QUESTIONS[1].text)).toBeInTheDocument();
  });
});
