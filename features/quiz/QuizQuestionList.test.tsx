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
    // Fewer than 10, none sorted yet: one round, open as the first.
    const items = within(screen.getByRole("list", { name: "Round 1 questions" })).getAllByRole("listitem");
    expect(items[0]).toHaveTextContent("Question 11: Capital of Kenya?");
    expect(items[0]).toHaveTextContent("Answer: Mombasa");
    expect(items[1]).toHaveTextContent("Answer: Kenyatta → Moi");
    expect(items[2]).toHaveTextContent("Info slide, not scored");
    expect(items[3]).toHaveTextContent("This question couldn’t be read.");
  });

  it("groups questions into rounds of 10 in quiz order, named by their main category, first round open", async () => {
    const make = (number: number, topic: string | null) => ({ ...questions[0], id: `q${number}`, number, topic });
    const quiz = [
      // Round 1: a mix, so General Knowledge.
      ...Array.from({ length: 10 }, (_, index) => make(index + 1, ["Geography", "Sports", "Entertainment", "Language", "Business"][index % 5])),
      // Round 2: mostly Geography, including an older narrow topic that belongs to it.
      ...Array.from({ length: 10 }, (_, index) => make(index + 11, index < 7 ? "Geography" : index === 7 ? "Kenyan Geography" : "Sports")),
      // Round 3: not sorted yet, and short.
      ...Array.from({ length: 3 }, (_, index) => make(index + 21, null)),
    ];
    render(<QuizQuestionList nightId={NIGHT} questions={quiz} />);
    const sections = screen.getAllByRole("button").filter((button) => button.hasAttribute("aria-expanded"));
    expect(sections.map((button) => button.textContent)).toEqual([
      "Round 1: General Knowledge10 questions",
      "Round 2: Geography10 questions",
      "Round 33 questions",
    ]);
    expect(sections.map((button) => button.getAttribute("aria-expanded"))).toEqual(["true", "false", "false"]);

    await userEvent.click(sections[1]);
    const round2 = within(screen.getByRole("list", { name: "Round 2: Geography questions" })).getAllByRole("listitem");
    expect(round2[0]).toHaveTextContent("Question 11:");
    expect(round2).toHaveLength(10);
  });

  it("never gives two rounds the same name, even when their questions lean the same way", async () => {
    const { roundNames } = await import("./QuizQuestionList");
    const round = (topics: (string | null)[]) => topics.map((topic, index) => ({ ...questions[0], id: `${topic}-${index}`, number: index, topic }));
    const names = roundNames([
      round(["Geography", "Geography", "Sports", "Entertainment", "Language", "Business", "Geography", "Sports", "Food & Drink", "History & Politics"]),
      round(["Geography", "Geography", "Geography", "Geography", "Geography", "Geography", "Kenyan Geography", "Sports", "Sports", "Language"]),
      round(["Entertainment", "Entertainment", "Sports", "Entertainment", "Language", "Business", "Geography", "Sports", "Food & Drink", "History & Politics"]),
      round(["Sports", "Sports", "Sports", "Sports", "Geography", "Sports", "Sports", "Sports", "Sports", "Sports"]),
      round(["History & Politics", "Entertainment", "Sports", "Language", "Business", "Geography", "Food & Drink", "Science & Tech", "Language", "Business"]),
    ]);
    // The strongly Geography round keeps it; the mixed first round takes General Knowledge.
    expect(names).toEqual(["General Knowledge", "Geography", "Entertainment", "Sports", "Language"]);
    expect(new Set(names).size).toBe(names.length);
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
