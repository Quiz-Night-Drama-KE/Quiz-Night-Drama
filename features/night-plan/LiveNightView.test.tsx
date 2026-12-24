import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { LiveNightView } from "./LiveNightView";
import type { NightPlan } from "./queries";

const plan = {
  id: "n1",
  orgId: "o1",
  title: "Friday quiz",
  venue: "Kilimani",
  nightDate: "2026-12-04",
  questionSeconds: 30,
  finalBonus: false, checkinTone: "playful",
  status: "live",
  rounds: [
    {
      id: "r1",
      number: 1,
      topic: "Geography",
      plannedCount: 10,
      aiNotes: "", checkin: null,
      questions: [{ id: "q1", roundId: "r1", status: "approved", source: "manual", aiCheck: null, question: { type: "typeanswer", text: "Capital of Kenya?", answer: "Nairobi", alts: [] } }],
    },
  ],
  pending: [],
  unreadableCount: 0,
  readiness: { plannedCount: 10, questionCount: 1, pendingCount: 0, shortRoundCount: 1, blocker: "", label: "", labelTone: "neutral" },
} as NightPlan;

describe("LiveNightView", () => {
  it("shows a live night read-only, with the way back to the host controls", () => {
    render(<LiveNightView plan={plan} />);
    expect(screen.getByText("This night is live")).toBeInTheDocument();
    expect(screen.getByText(/locked until the game ends/)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Open host controls" })).toHaveAttribute("href", "/live/game");
    expect(screen.getByRole("region", { name: "Round 1: Geography" })).toHaveTextContent("Capital of Kenya?");
    // Nothing to edit: no buttons at all besides the links.
    expect(screen.queryAllByRole("button")).toHaveLength(0);
  });
});
