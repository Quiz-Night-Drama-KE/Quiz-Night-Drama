import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
vi.mock("@/features/live/actions", () => ({ startGame: vi.fn(async () => ({})) }));
vi.mock("../duplicateAction", () => ({ duplicateNight: vi.fn(async () => ({})) }));
vi.mock("../actions", () => ({ deleteNights: vi.fn(async () => ({})) }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn(), refresh: vi.fn() }) }));

const { NightCard } = await import("./NightCard");

const night = { id: "n1", title: "Friday quiz", venue: "Kilimani", night_date: "2026-11-01", status: "played" as const };

describe("NightCard links", () => {
  it("opens a night run in the app in Plan, and an imported quiz in Past quizzes", () => {
    const { rerender } = render(<NightCard night={{ ...night, imported: false }} />);
    expect(screen.getByRole("link")).toHaveAttribute("href", "/nights/n1");
    rerender(<NightCard night={{ ...night, imported: true }} />);
    expect(screen.getByRole("link")).toHaveAttribute("href", "/nights/n1");
  });
});

describe("NightCard Go live", () => {
  const draft = (blocker: string) => ({
    id: "d1",
    title: "Friday quiz",
    venue: "Kilimani",
    night_date: "2026-12-04",
    status: "draft" as const,
    readiness: { plannedCount: 10, questionCount: blocker ? 0 : 10, pendingCount: 0, shortRoundCount: 0, blocker, label: blocker ? "No rounds yet" : "Ready to go live", labelTone: blocker ? ("neutral" as const) : ("success" as const) },
  });

  it("lets a ready night go live from its card, and the card still opens the plan", () => {
    render(<NightCard night={draft("")} liveGameTitle={null} />);
    expect(screen.getByRole("button", { name: "Go live" })).toBeEnabled();
    expect(screen.getByRole("link", { name: /Friday quiz/ })).toHaveAttribute("href", "/nights/d1");
  });

  it("disables Go live with the reason when the night has no rounds or questions", () => {
    render(<NightCard night={draft("Add a round to get started.")} liveGameTitle={null} />);
    const goLive = screen.getByRole("button", { name: "Go live" });
    expect(goLive).toBeDisabled();
    expect(goLive).toHaveAccessibleDescription(/^Add a round to get started\./);
    expect(screen.getByText("Add a round to get started.")).toHaveClass("sr-only");
    expect(screen.queryByRole("link", { name: "Fix it" })).not.toBeInTheDocument();
  });

  it("disables Go live while another night is live", () => {
    render(<NightCard night={draft("")} liveGameTitle="Thursday quiz" />);
    const goLive = screen.getByRole("button", { name: "Go live" });
    expect(goLive).toBeDisabled();
    expect(goLive).toHaveAccessibleDescription(/Thursday quiz is live right now\. Only one night can run at a time: resume or end it first\./);
    expect(screen.queryByRole("link", { name: "Fix it" })).not.toBeInTheDocument();
  });

  it("has no Go live outside Plan", () => {
    render(<NightCard night={draft("")} />);
    expect(screen.queryByRole("button", { name: "Go live" })).not.toBeInTheDocument();
  });
});

describe("NightCard shared structure", () => {
  const base = { id: "x1", title: "Friday quiz", venue: "Kilimani", night_date: "2026-11-01", status: "played" as const };

  it("always shows a venue line, a single status chip, and a footer", () => {
    const { container, rerender } = render(<NightCard night={{ ...base, venue: "", imported: false, questionCount: 20, percentCorrect: 40 }} />);
    expect(screen.getByText("No venue")).toBeInTheDocument();
    expect(screen.getByText("Played")).toBeInTheDocument();
    expect(screen.getByText("20 questions, 40% right")).toBeInTheDocument();
    rerender(<NightCard night={{ ...base, imported: true, questionCount: 50, percentCorrect: 54 }} />);
    expect(screen.getByText("Imported")).toBeInTheDocument();
    expect(screen.queryByText("Played")).not.toBeInTheDocument();
    const footer = container.querySelector(".border-t");
    expect(footer).not.toHaveTextContent("Imported");
    expect(footer).toHaveTextContent("50 questions, 54% right");
  });
});

describe("NightGrid list view", () => {
  it("shows nights as compact rows, still linking to each night and offering Go live on Plan", async () => {
    const { NightGrid } = await import("./NightGrid");
    const userEvent = (await import("@testing-library/user-event")).default;
    localStorage.clear();
    const ready = { id: "d1", title: "Friday quiz", venue: "Kilimani", night_date: "2026-12-04", status: "draft" as const, readiness: { plannedCount: 10, questionCount: 10, pendingCount: 0, shortRoundCount: 0, blocker: "", label: "Ready to go live", labelTone: "success" as const } };
    render(<NightGrid nights={[ready]} liveGameTitle={null} viewKey="test-plan" showViewToggle />);
    await userEvent.click(screen.getByRole("button", { name: "List" }));
    const row = screen.getByRole("list", { name: "Quiz nights" });
    expect(row).toHaveTextContent("4 Dec 2026");
    expect(row).toHaveTextContent("Ready to go live");
    expect(row).toHaveTextContent("10 questions");
    expect(screen.getByRole("link", { name: /Friday quiz/ })).toHaveAttribute("href", "/nights/d1");
    expect(screen.getByRole("button", { name: "Go live" })).toBeEnabled();
    localStorage.clear();
  });
});


describe("NightGrid heading", () => {
  it("shows each list's own heading with its count", async () => {
    const { NightGrid } = await import("./NightGrid");
    const played = { id: "p1", title: "Last Friday", venue: "", night_date: "2026-11-01", status: "played" as const, imported: false };
    render(
      <>
        <NightGrid heading="Past quizzes" nights={[played]} viewKey="test-heading" />
        <NightGrid heading="Past quizzes" nights={[{ ...played, id: "p2", imported: true }, { ...played, id: "p3", imported: true }]} viewKey="test-library" />
      </>,
    );
    expect(screen.getByRole("heading", { name: "Past quizzes (1)" })).toHaveAttribute("id", "test-heading-past-quizzes-heading");
    expect(screen.getByRole("heading", { name: "Past quizzes (2)" })).toHaveAttribute("id", "test-library-past-quizzes-heading");
  });
});

describe("NightRow on phones", () => {
  const selection = { isSelected: () => false, toggle: vi.fn() };
  const readiness = { plannedCount: 35, questionCount: 30, pendingCount: 0, shortRoundCount: 1, blocker: "Add 5 more.", label: "30 of 35 questions", labelTone: "warning" as const };

  it("skips the short date when the title already has it, and shows it when it doesn't", async () => {
    const { NightRow } = await import("./NightRow");
    const dated = { id: "d1", title: "K1 Klubhouse, Fri 18 Dec 2026", venue: "K1 Klubhouse", night_date: "2026-12-18", status: "draft" as const, readiness };
    const { rerender } = render(<NightRow night={dated} liveGameTitle={null} selection={selection} />);
    expect(screen.queryByText(/, Fri 18 Dec$/)).not.toBeInTheDocument();
    rerender(<NightRow night={{ ...dated, title: "Christmas special" }} liveGameTitle={null} selection={selection} />);
    expect(screen.getByText(", Fri 18 Dec")).toHaveClass("min-[641px]:hidden");
  });

  it("hides a draft's plain count on phones, since its chip already says it, and keeps Go live and ⋮ in the row", async () => {
    const { NightRow } = await import("./NightRow");
    const draft = { id: "d2", title: "Friday quiz", venue: "Kilimani", night_date: "2026-12-04", status: "draft" as const, readiness };
    render(<NightRow night={draft} liveGameTitle={null} selection={selection} />);
    expect(screen.getByText("30 of 35 questions")).toBeInTheDocument();
    expect(screen.getByText("30 questions")).toHaveClass("max-[640px]:hidden");
    expect(screen.getByRole("button", { name: "Go live" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Actions for Friday quiz" })).toBeInTheDocument();
  });
});

describe("NightCard on small phones", () => {
  it("moves the title under the date when the card is narrow, instead of squeezing it", () => {
    render(<NightCard night={{ ...night, imported: false }} />);
    expect(screen.getByRole("article")).toHaveClass("@container");
    expect(screen.getByRole("heading", { name: /Friday quiz/ }).parentElement).toHaveClass("@max-[18rem]:basis-full");
  });
});
