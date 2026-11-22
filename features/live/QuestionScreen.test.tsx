import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { QuestionScreen } from "./QuestionScreen";
import type { VenueQuestion, VenueView } from "./venue";

const question: VenueQuestion = {
  number: 1, type: "button", text: "Capital of Kenya?", body: null, options: ["Mombasa", "Nairobi"], items: null,
  unit: null, imageUrl: null, hasCheckin: false, musicAsk: null, acceptsRange: false, answer: null,
};
const view = { round: { number: 0, topic: "Geography" }, secondsLeft: 12, questionSeconds: 30 } as VenueView;

describe("QuestionScreen", () => {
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

  it("shows no clock on an info slide", () => {
    render(<QuestionScreen view={view} question={{ ...question, number: null, type: "info", options: null }} />);
    expect(screen.queryByRole("timer")).not.toBeInTheDocument();
  });
});
