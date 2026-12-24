import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { NightPlanTabs } from "./NightPlanTabs";

describe("NightPlanTabs", () => {
  it("opens on the rounds and switches to the check-ins, naming the count and tone", async () => {
    render(<NightPlanTabs roundCount={6} checkinTone="workplace" rounds={<p>Round list</p>} checkins={<p>Check-in list</p>} />);
    expect(screen.getByRole("tab", { name: "Rounds 6" })).toHaveAttribute("aria-selected", "true");
    expect(screen.getByText("Round list")).toBeVisible();
    await userEvent.click(screen.getByRole("tab", { name: "Check-ins Workplace" }));
    expect(screen.getByText("Check-in list")).toBeVisible();
    expect(screen.queryByText("Round list")).not.toBeInTheDocument();
  });
});
