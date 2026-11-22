import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

vi.mock("@/features/live/actions", () => ({ startGame: vi.fn(async () => ({})) }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn() }) }));

const { QuizNightBrowser } = await import("./QuizNightBrowser");

const readiness = { plannedCount: 10, questionCount: 10, pendingCount: 0, shortRoundCount: 0, blocker: "", label: "Ready to go live", labelTone: "success" as const };
const nights = [
  { id: "d1", title: "Next Friday", venue: "", night_date: "2026-12-04", status: "draft" as const, readiness },
  { id: "p1", title: "Last Friday", venue: "", night_date: "2026-11-20", status: "played" as const, imported: false, questionCount: 40, percentCorrect: 55 },
  { id: "p2", title: "Two weeks ago", venue: "", night_date: "2026-11-13", status: "played" as const, imported: false, questionCount: 30, percentCorrect: null },
];

const titles = () => within(screen.getByRole("list", { name: "Quiz nights" })).getAllByRole("link").map((link) => link.textContent);

describe("QuizNightBrowser", () => {
  it("shows every night in one list, newest first, with filters that count each kind", () => {
    render(<QuizNightBrowser nights={nights} liveGameTitle={null} />);
    expect(screen.getAllByRole("button", { name: /^(All|Drafts|Past quizzes) \(/ }).map((button) => button.textContent)).toEqual(["All (3)", "Drafts (1)", "Past quizzes (2)"]);
    expect(titles()).toEqual(["Next Friday", "Last Friday", "Two weeks ago"]);
    // No sections: one list, each night labelled with its status.
    expect(screen.queryByRole("heading", { name: /Drafts|Past quizzes/ })).not.toBeInTheDocument();
    expect(screen.getAllByText("Past quiz")).toHaveLength(2);
    // The List / Cards switch shares the filters' row, at its far end.
    const filters = screen.getByRole("group", { name: "Show" });
    expect(screen.getByRole("group", { name: "Show nights as" }).parentElement).toBe(filters.parentElement);
    expect(screen.getAllByRole("group", { name: "Show nights as" })).toHaveLength(1);
  });

  it("narrows to drafts or played nights", async () => {
    render(<QuizNightBrowser nights={nights} liveGameTitle={null} />);
    await userEvent.click(screen.getByRole("button", { name: "Drafts (1)" }));
    expect(titles()).toEqual(["Next Friday"]);
    expect(screen.getByRole("button", { name: "Go live" })).toBeEnabled();
    await userEvent.click(screen.getByRole("button", { name: "Past quizzes (2)" }));
    expect(titles()).toEqual(["Last Friday", "Two weeks ago"]);
  });

  it("explains an empty filter", async () => {
    render(<QuizNightBrowser nights={[nights[0]]} liveGameTitle={null} />);
    await userEvent.click(screen.getByRole("button", { name: "Past quizzes (0)" }));
    expect(screen.getByText(/No past quizzes yet/)).toBeInTheDocument();
  });
});
