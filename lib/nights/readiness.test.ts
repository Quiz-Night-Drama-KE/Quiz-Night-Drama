import { describe, expect, it } from "vitest";
import { nightReadiness } from "./readiness";

describe("nightReadiness", () => {
  it("needs a round first", () => {
    expect(nightReadiness([], 0)).toMatchObject({ blocker: "Add a round to get started.", label: "No rounds yet" });
  });

  it("needs questions in the rounds", () => {
    expect(nightReadiness([{ plannedCount: 10, questionCount: 0 }], 0)).toMatchObject({
      blocker: "Add questions to your rounds.",
      label: "0 of 10 questions",
    });
  });

  it("needs every question reviewed", () => {
    expect(nightReadiness([{ plannedCount: 2, questionCount: 2 }], 1)).toMatchObject({
      blocker: "Review 1 question before making it live.",
      label: "1 to review",
      labelTone: "warning",
    });
  });

  it("can go live with fewer questions than planned, and counts the short rounds", () => {
    const readiness = nightReadiness(
      [
        { plannedCount: 10, questionCount: 5 },
        { plannedCount: 10, questionCount: 10 },
      ],
      0,
    );
    expect(readiness).toMatchObject({ blocker: "", shortRoundCount: 1, label: "15 of 20 questions", questionCount: 15, plannedCount: 20 });
  });

  it("is ready when every round is full and reviewed", () => {
    expect(nightReadiness([{ plannedCount: 1, questionCount: 1 }], 0)).toMatchObject({ blocker: "", label: "Ready to go live", labelTone: "success" });
  });
});
