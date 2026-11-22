import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { LiveGameLinks, LiveGameStatus } from "./LiveGameStatus";

const runningGameTitle = vi.fn<() => Promise<string | null>>();
vi.mock("@/features/live/queries", () => ({ runningGameTitle: () => runningGameTitle() }));

describe("LiveGameLinks", () => {
  it("leads back to the host controls and opens the venue screen in a new tab", () => {
    render(<LiveGameLinks title="Thursday quiz" layout="header" />);
    expect(screen.getByRole("link", { name: /Live\s*Thursday quiz: open the host controls/ })).toHaveAttribute("href", "/live/game");
    const screenLink = screen.getByRole("link", { name: "Open the venue screen (new tab)" });
    expect(screenLink).toHaveAttribute("href", "/screen");
    expect(screenLink).toHaveAttribute("target", "_blank");
  });
});

describe("LiveGameStatus", () => {
  it("shows the running night's name", async () => {
    runningGameTitle.mockResolvedValue("Thursday quiz");
    render(await LiveGameStatus({ layout: "header" }));
    expect(screen.getByText("Thursday quiz")).toBeInTheDocument();
  });

  it("shows nothing when no night is live", async () => {
    runningGameTitle.mockResolvedValue(null);
    expect(await LiveGameStatus({ layout: "strip" })).toBeNull();
  });
});
