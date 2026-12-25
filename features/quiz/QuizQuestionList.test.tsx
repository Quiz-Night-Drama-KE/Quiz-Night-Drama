import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import type { Question } from "@/lib/questions/types";
import { QuizQuestionList } from "./QuizQuestionList";

const questions = [
  { id: "q1", number: 11, question: { type: "button", text: "Capital of Kenya?", options: ["Mombasa", "Nairobi", "Kisumu", "Nakuru"], answer: "Mombasa" } as Question },
  { id: "q2", number: 12, question: { type: "reorder", text: "Oldest first", items: ["Kenyatta", "Moi"] } as Question },
  { id: "q3", number: 13, question: { type: "info", text: "Happy hour", body: "" } as Question },
  { id: "q4", number: 14, question: null },
];

describe("QuizQuestionList", () => {
  it("lists every question in order with its quiz number and answer, with no guessed rounds or topics", () => {
    render(<QuizQuestionList questions={questions} />);
    expect(screen.queryByRole("button", { expanded: false })).not.toBeInTheDocument();
    const list = screen.getByRole("list", { name: "Questions" });
    // The questions themselves, not the numbered items inside an order answer.
    const items = within(list).getAllByRole("listitem").filter((item) => item.parentElement === list);
    expect(items[0]).toHaveTextContent("Question 11: Capital of Kenya?");
    expect(items[0]).toHaveTextContent("Answer: Mombasa");
    // An order shows as a numbered list, not "Kenyatta → Moi".
    expect(items[1]).toHaveTextContent("Answer: 1Kenyatta2Moi");
    expect(items[2]).toHaveTextContent("Info slide, not scored");
    expect(items[3]).toHaveTextContent("This question couldn’t be read.");
  });

  it("is read only: a played night's answers can't be edited", () => {
    render(<QuizQuestionList questions={questions} />);
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("textbox")).not.toBeInTheDocument();
  });
});

describe("QuizQuestionList difficulty", () => {
  it("shows measured difficulty when there are enough results", () => {
    render(<QuizQuestionList questions={[{ ...questions[0], difficulty: { level: "hard", percentCorrect: 25 } }]} />);
    expect(screen.getByText("Hard, 25% correct")).toBeInTheDocument();
  });
});
