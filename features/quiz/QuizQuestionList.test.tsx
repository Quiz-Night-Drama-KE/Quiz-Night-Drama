import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { Question } from "@/lib/questions/types";
import { QuizQuestionList } from "./QuizQuestionList";

const updateAnswer = vi.fn<(nightId: string, questionId: string, question: Question) => Promise<{ error?: string }>>();
vi.mock("./actions", () => ({
  updateAnswer: (nightId: string, questionId: string, question: Question) => updateAnswer(nightId, questionId, question),
}));

const NIGHT = "11111111-1111-4111-8111-111111111111";
const questions = [
  { id: "q1", number: 11, question: { type: "button", text: "Capital of Kenya?", options: ["Mombasa", "Nairobi", "Kisumu", "Nakuru"], answer: "Mombasa" } as Question },
  { id: "q2", number: 12, question: { type: "reorder", text: "Oldest first", items: ["Kenyatta", "Moi"] } as Question },
  { id: "q3", number: 13, question: { type: "info", text: "Happy hour", body: "" } as Question },
  { id: "q4", number: 14, question: null },
];

describe("QuizQuestionList", () => {
  beforeEach(() => updateAnswer.mockReset().mockResolvedValue({}));

  it("keeps quiz numbering and shows each answer", () => {
    render(<QuizQuestionList nightId={NIGHT} questions={questions} />);
    // None of these have a topic yet, so they share one section, open as the first.
    const items = within(screen.getByRole("list", { name: "No topic yet questions" })).getAllByRole("listitem");
    expect(items[0]).toHaveTextContent("Question 11: Capital of Kenya?");
    expect(items[0]).toHaveTextContent("Answer: Mombasa");
    expect(items[1]).toHaveTextContent("Answer: Kenyatta → Moi");
    expect(items[2]).toHaveTextContent("Info slide, not scored");
    expect(items[3]).toHaveTextContent("This question couldn’t be read.");
  });

  it("groups questions by topic in quiz order, untagged last, with only the first section open", async () => {
    const tagged = [
      { ...questions[0], id: "a", number: 1, topic: "Geography" },
      { ...questions[0], id: "b", number: 2, topic: null },
      { ...questions[0], id: "c", number: 3, topic: "Kenyan Music" },
      { ...questions[0], id: "d", number: 4, topic: "geography " },
    ];
    render(<QuizQuestionList nightId={NIGHT} questions={tagged} />);
    const sections = screen.getAllByRole("button", { name: /question/ }).filter((button) => button.hasAttribute("aria-expanded"));
    expect(sections.map((button) => button.textContent)).toEqual(["Geography2 questions", "Kenyan Music1 question", "No topic yet1 question"]);
    expect(sections.map((button) => button.getAttribute("aria-expanded"))).toEqual(["true", "false", "false"]);
    expect(within(screen.getByRole("list", { name: "Geography questions" })).getAllByRole("listitem").map((item) => item.textContent?.match(/Question (\d+)/)?.[1])).toEqual(["1", "4"]);

    await userEvent.click(sections[1]);
    expect(screen.getByRole("list", { name: "Kenyan Music questions" })).toBeInTheDocument();
  });

  it("only offers answer editing where it applies", () => {
    render(<QuizQuestionList nightId={NIGHT} questions={questions} />);
    expect(screen.getAllByRole("button", { name: /Edit answer/ })).toHaveLength(1);
  });

  it("edits only the answer and saves it", async () => {
    render(<QuizQuestionList nightId={NIGHT} questions={questions} />);
    await userEvent.click(screen.getByRole("button", { name: "Edit answer to question 11" }));

    await userEvent.click(screen.getByRole("combobox", { name: "Correct answer" }));
    await userEvent.click(await screen.findByRole("option", { name: /Nairobi/ }));
    await userEvent.click(screen.getByRole("button", { name: "Save answer" }));

    await waitFor(() => expect(updateAnswer).toHaveBeenCalledWith(NIGHT, "q1", { ...questions[0].question, answer: "Nairobi" }));
    await waitFor(() => expect(screen.queryByLabelText("Correct answer")).not.toBeInTheDocument());
  });

  it("keeps the editor open and shows the error when saving fails", async () => {
    updateAnswer.mockResolvedValue({ error: "The answer couldn’t be saved. Try again." });
    render(<QuizQuestionList nightId={NIGHT} questions={questions} />);
    await userEvent.click(screen.getByRole("button", { name: "Edit answer to question 11" }));
    await userEvent.click(screen.getByRole("button", { name: "Save answer" }));

    expect(await screen.findByRole("alert")).toHaveTextContent("The answer couldn’t be saved.");
    expect(screen.getByLabelText("Correct answer")).toBeInTheDocument();
  });

  it("cancels without saving", async () => {
    render(<QuizQuestionList nightId={NIGHT} questions={questions} />);
    await userEvent.click(screen.getByRole("button", { name: "Edit answer to question 11" }));
    await userEvent.click(screen.getByRole("button", { name: "Cancel" }));

    expect(updateAnswer).not.toHaveBeenCalled();
    expect(screen.getByText("Mombasa")).toBeInTheDocument();
  });
});

describe("QuizQuestionList difficulty", () => {
  it("shows measured difficulty when there are enough results", () => {
    render(<QuizQuestionList nightId={NIGHT} questions={[{ ...questions[0], difficulty: { level: "hard", percentCorrect: 25 } }]} />);
    expect(screen.getByText("Hard, 25% correct")).toBeInTheDocument();
  });
});
