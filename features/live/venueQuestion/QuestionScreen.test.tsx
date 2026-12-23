import { act, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { QuestionScreen } from "./QuestionScreen";
import type { VenueQuestion, VenueView } from "../venueView/venue";

const question: VenueQuestion = {
  number: 1, type: "button", text: "Capital of Kenya?", body: null, options: ["Mombasa", "Nairobi"], items: null,
  unit: null, imageUrl: null, hasCheckin: false, musicAsk: null, acceptsRange: false, answer: null, answerOrder: null, isBonus: false, optionCounts: null,
};
const view = { round: { number: 0, topic: "Geography" }, secondsLeft: 12, questionSeconds: 30 } as VenueView;

describe("QuestionScreen", () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it("plays a drumroll when the question closes, then shows the answer", () => {
    const { rerender } = render(<QuestionScreen view={view} question={question} />);
    rerender(<QuestionScreen view={{ ...view, secondsLeft: 0 }} question={{ ...question, answer: "Nairobi" }} />);
    expect(screen.getByRole("status")).toHaveTextContent("Drumroll, please");
    expect(screen.queryByText("Nairobi", { selector: ".font-extrabold" })).not.toBeInTheDocument();
    act(() => vi.advanceTimersByTime(3000));
    expect(screen.queryByText(/Drumroll/)).not.toBeInTheDocument();
    expect(screen.getByRole("status")).toHaveTextContent("Nairobi");
  });

  it("says time's up but keeps the answer back until the host reveals it", () => {
    render(<QuestionScreen view={{ ...view, secondsLeft: 0 }} question={question} />);
    expect(screen.getByText("Time’s up! The answer is coming…")).toBeInTheDocument();
    expect(screen.queryByText(/Drumroll/)).not.toBeInTheDocument();
  });

  it("shows the answer straight away on a screen opened after the question closed", () => {
    render(<QuestionScreen view={{ ...view, secondsLeft: 0 }} question={{ ...question, answer: "Nairobi" }} />);
    expect(screen.queryByText(/Drumroll/)).not.toBeInTheDocument();
    expect(screen.getByRole("status")).toHaveTextContent("Nairobi");
  });

  it("shows the clock beside the question and keeps the answer hidden while teams can answer", () => {
    render(<QuestionScreen view={view} question={question} />);
    expect(screen.getByRole("timer", { name: "12 seconds left" })).toBeInTheDocument();
    expect(screen.queryByText("Answer")).not.toBeInTheDocument();
  });

  it("reveals the answer once time is up", () => {
    render(<QuestionScreen view={{ ...view, secondsLeft: 0 }} question={{ ...question, answer: "Nairobi" }} />);
    expect(screen.getByRole("timer", { name: "Time's up" })).toBeInTheDocument();
    expect(screen.getByRole("status")).toHaveTextContent("AnswerNairobi");
  });

  it("shows an empty answer field for a typed answer, gone once the answer is shown", () => {
    const typed = { ...question, type: "typeanswer" as const, options: null };
    const { rerender } = render(<QuestionScreen view={view} question={typed} />);
    expect(screen.getByText("Type your answer on your phone")).toBeVisible();
    rerender(<QuestionScreen view={{ ...view, secondsLeft: 0 }} question={{ ...typed, answer: "Lamu" }} />);
    act(() => vi.advanceTimersByTime(3000));
    expect(screen.queryByText("Type your answer on your phone")).not.toBeInTheDocument();
  });

  it("shows a number field with its unit, and says when close counts", () => {
    render(<QuestionScreen view={view} question={{ ...question, type: "range", options: null, unit: "km", acceptsRange: true }} />);
    expect(screen.getByText("Type a number on your phone")).toBeVisible();
    expect(screen.getByText("km")).toBeVisible();
    expect(screen.getByText("Close counts!")).toBeVisible();
  });

  it("shows no clock on an info slide", () => {
    render(<QuestionScreen view={view} question={{ ...question, number: null, type: "info", options: null }} />);
    expect(screen.queryByRole("timer")).not.toBeInTheDocument();
  });

  it("sorts a put-in-order question's tiles into the right order, numbered, when time is up", () => {
    const order = { ...question, type: "reorder", options: null, items: ["Moi", "Kenyatta", "Kibaki"] };
    const { rerender } = render(<QuestionScreen view={view} question={order} />);
    expect(screen.getByText("Put these in the right order")).toBeInTheDocument();
    rerender(<QuestionScreen view={{ ...view, secondsLeft: 0 }} question={{ ...order, answerOrder: ["Kenyatta", "Moi", "Kibaki"] }} />);
    act(() => vi.advanceTimersByTime(3000));
    const list = screen.getByRole("list", { name: "The right order" });
    expect([...list.querySelectorAll("li")].map((item) => item.textContent)).toEqual(["11. Kenyatta", "22. Moi", "33. Kibaki"]); // badge number, then "1. " for screen readers
  });

  it("shows how the room answered once time is up, with the right option ticked", () => {
    render(
      <QuestionScreen
        view={{ ...view, secondsLeft: 0 }}
        question={{ ...question, answer: "Nairobi", optionCounts: [{ option: "Mombasa", count: 2, isCorrect: false }, { option: "Nairobi", count: 5, isCorrect: true }] }}
      />,
    );
    const bars = screen.getByRole("list", { name: "How the room answered" });
    expect(bars).toHaveTextContent("A. Mombasa2 teams");
    expect(bars).toHaveTextContent("B. Nairobi (right answer)5 teams");
    // Two per row on a TV, so four options fit without scrolling.
    expect(bars).toHaveClass("min-[700px]:grid-cols-2");
  });

  it("shows a poll's results live, with nothing marked right", () => {
    render(<QuestionScreen view={view} question={{ ...question, number: null, type: "info", options: null, optionCounts: [{ option: "Sukuma", count: 3, isCorrect: false }] }} />);
    expect(screen.getByRole("list", { name: "Poll results" })).toHaveTextContent("A. Sukuma3 teams");
  });
});
