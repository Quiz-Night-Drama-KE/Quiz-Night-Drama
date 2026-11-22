import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
vi.mock("@/features/live/actions", () => ({ startGame: vi.fn(async () => ({})) }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn() }) }));

const { NightCard } = await import("./NightCard");

const night = { id: "n1", title: "Friday quiz", venue: "Kilimani", night_date: "2026-11-01", status: "played" as const };

describe("NightCard links", () => {
  it("opens a night run in the app in Plan, and an imported quiz in Past quizzes", () => {
    const { rerender } = render(<NightCard night={{ ...night, imported: false }} />);
    expect(screen.getByRole("link")).toHaveAttribute("href", "/plan/n1");
    rerender(<NightCard night={{ ...night, imported: true }} />);
    expect(screen.getByRole("link")).toHaveAttribute("href", "/past-quizzes/n1");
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
    expect(screen.getByRole("link", { name: /Friday quiz/ })).toHaveAttribute("href", "/plan/d1");
  });

  it("disables Go live with the reason when the night has no rounds or questions", () => {
    render(<NightCard night={draft("Add a round to get started.")} liveGameTitle={null} />);
    const goLive = screen.getByRole("button", { name: "Go live" });
    expect(goLive).toBeDisabled();
    expect(goLive).toHaveAccessibleDescription("Add a round to get started.");
  });

  it("disables Go live while another night is live", () => {
    render(<NightCard night={draft("")} liveGameTitle="Thursday quiz" />);
    expect(screen.getByRole("button", { name: "Go live" })).toBeDisabled();
    expect(screen.getByText("Thursday quiz is live right now. End it before starting another.")).toBeInTheDocument();
  });

  it("has no Go live outside Plan", () => {
    render(<NightCard night={draft("")} />);
    expect(screen.queryByRole("button", { name: "Go live" })).not.toBeInTheDocument();
  });
});
