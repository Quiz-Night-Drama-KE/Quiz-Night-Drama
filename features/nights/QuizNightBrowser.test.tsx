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
  { id: "i1", title: "Old pub quiz", venue: "", night_date: "2025-06-06", status: "played" as const, imported: true, questionCount: 50, percentCorrect: null },
];

const titles = () =>
  within(screen.getByRole("list", { name: "Quiz nights" }))
    .getAllByRole("link")
    .filter((link) => link.textContent !== "Fix it")
    .map((link) => link.textContent)
    .filter((text) => text !== "Resume");

describe("QuizNightBrowser", () => {
  it("shows every night in one list, upcoming and past, imported ones included, newest first", () => {
    render(<QuizNightBrowser nights={nights} liveGameTitle={null} />);
    expect(screen.getAllByRole("button", { name: /^(All|Upcoming|Past) \(/ }).map((button) => button.textContent)).toEqual(["All (4)", "Upcoming (1)", "Past (3)"]);
    expect(titles()).toEqual(["Next Friday", "Last Friday", "Two weeks ago", "Old pub quiz"]);
    // No sections: one list, each night labelled with its status; an import says so.
    expect(screen.queryByRole("heading", { name: /Upcoming|Past/ })).not.toBeInTheDocument();
    expect(screen.getAllByText("Past quiz")).toHaveLength(2);
    expect(screen.getAllByText("Imported")).toHaveLength(1);
    expect(screen.getByRole("link", { name: /Old pub quiz/ })).toHaveAttribute("href", expect.stringMatching(/\/i1$/));
    // The List / Cards switch shares the filters' row, at its far end.
    const filters = screen.getByRole("group", { name: "Show" });
    expect(filters.parentElement).toContainElement(screen.getByRole("group", { name: "Show nights as" }));
    expect(screen.getAllByRole("group", { name: "Show nights as" })).toHaveLength(1);
  });

  it("narrows to upcoming or past nights", async () => {
    render(<QuizNightBrowser nights={nights} liveGameTitle={null} />);
    await userEvent.click(screen.getByRole("button", { name: "Upcoming (1)" }));
    expect(titles()).toEqual(["Next Friday"]);
    expect(screen.getByRole("button", { name: "Go live" })).toBeEnabled();
    await userEvent.click(screen.getByRole("button", { name: "Past (3)" }));
    expect(titles()).toEqual(["Last Friday", "Two weeks ago", "Old pub quiz"]);
  });

  it("searches by title, and the counts follow the search", async () => {
    render(<QuizNightBrowser nights={nights} liveGameTitle={null} />);
    await userEvent.type(screen.getByRole("textbox", { name: "Search by title" }), "pub");
    expect(titles()).toEqual(["Old pub quiz"]);
    expect(screen.getByRole("button", { name: "Past (1)" })).toBeInTheDocument();
    await userEvent.type(screen.getByRole("textbox", { name: "Search by title" }), "zzz");
    expect(screen.getByText(/No nights match that title/)).toBeInTheDocument();
  });

  it("explains an empty filter", async () => {
    render(<QuizNightBrowser nights={[nights[0]]} liveGameTitle={null} />);
    await userEvent.click(screen.getByRole("button", { name: "Past (0)" }));
    expect(screen.getByText(/No past nights yet/)).toBeInTheDocument();
  });
});

describe("QuizNightBrowser with a night live", () => {
  const live = { id: "l1", title: "Tonight", venue: "", night_date: "2026-11-25", status: "live" as const, readiness };

  it("keeps the live night at the top of the list with Resume instead of Go live, and a Live now filter", async () => {
    render(<QuizNightBrowser nights={[live, nights[0]]} liveGameTitle="Tonight" />);
    expect(screen.getByRole("button", { name: "Live now (1)" })).toBeInTheDocument();
    expect(titles()).toEqual(["Tonight", "Next Friday"]);
    expect(screen.getByRole("link", { name: "Resume" })).toHaveAttribute("href", "/live/game");
    expect(screen.getByRole("link", { name: /Tonight/ })).toHaveAttribute("href", "/nights/l1");
    // The live night has no Go live; the draft's is disabled, with why printed under it.
    const goLive = screen.getByRole("button", { name: "Go live" });
    expect(goLive).toBeDisabled();
    expect(goLive).toHaveAccessibleDescription(/Tonight is live right now\. Only one night can run at a time: resume or end it first\./);
    expect(screen.getAllByText(/is live right now/)).toHaveLength(1);

    await userEvent.click(screen.getByRole("button", { name: "Live now (1)" }));
    expect(titles()).toEqual(["Tonight"]);
  });

  it("has no Live now filter when nothing is live", () => {
    render(<QuizNightBrowser nights={nights} liveGameTitle={null} />);
    expect(screen.queryByRole("button", { name: /Live now/ })).not.toBeInTheDocument();
  });
});
