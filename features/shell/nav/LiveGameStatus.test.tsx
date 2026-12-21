import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { LiveGameLinks, LiveGameStatus } from "./LiveGameStatus";

const runningGameTitle = vi.fn<() => Promise<string | null>>();
vi.mock("@/features/live/queries", () => ({ runningGameTitle: () => runningGameTitle() }));

describe("LiveGameLinks", () => {
  it("leads back to the host controls, with no venue screen link in the navbar", () => {
    render(<LiveGameLinks title="Thursday quiz" layout="header" />);
    expect(screen.getByRole("link", { name: /Live\s*Thursday quiz: open the host controls/ })).toHaveAttribute("href", "/live/game");
    expect(screen.queryByRole("link", { name: /venue screen/ })).not.toBeInTheDocument();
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
