import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

vi.mock("@/features/live/actions", () => ({ startGame: vi.fn(async () => ({})) }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn() }) }));

const { PastQuizBrowser } = await import("./PastQuizBrowser");
import type { Night } from "./queries";

const nights: Night[] = [
  { id: "1", title: "Quiz on 18 Apr 2020", venue: null, night_date: "2020-04-18", status: "played", imported: true, questionCount: 50, percentCorrect: 62 },
  { id: "2", title: "Friday trivia #42", venue: "Kilimani Taproom", night_date: "2026-10-16", status: "played", questionCount: 40, percentCorrect: null },
];

describe("PastQuizBrowser", () => {
  it("lists every quiz with how it went", () => {
    render(<PastQuizBrowser nights={nights} />);
    expect(screen.getByText("2 quizzes, 90 questions")).toBeInTheDocument();
    // List is the default view; its rows use the short form.
    expect(screen.getByText("62% right")).toBeInTheDocument();
  });

  it("searches by title and clears the filter", async () => {
    render(<PastQuizBrowser nights={nights} />);
    await userEvent.type(screen.getByLabelText("Search by title"), "friday");
    expect(screen.getByText("1 quiz, 40 questions")).toBeInTheDocument();
    expect(screen.queryByText("Quiz on 18 Apr 2020")).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Clear filters" }));
    expect(screen.getByText("2 quizzes, 90 questions")).toBeInTheDocument();
  });

  it("filters to a year with one tap", async () => {
    render(<PastQuizBrowser nights={nights} />);
    await userEvent.click(screen.getByRole("button", { name: /Date range: All dates/ }));
    await userEvent.click(await screen.findByRole("button", { name: "2020" }));
    expect(screen.getByText("1 quiz, 50 questions")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Date range: 1 Jan 2020 – 31 Dec 2020/ })).toBeInTheDocument();
  });

  it("says when nothing matches", async () => {
    render(<PastQuizBrowser nights={nights} />);
    await userEvent.type(screen.getByLabelText("Search by title"), "zzz");
    expect(screen.getByText("No quizzes match. Try another title or dates.")).toBeInTheDocument();
  });
});
