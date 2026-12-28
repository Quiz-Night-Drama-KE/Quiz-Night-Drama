import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { RunningGameSummary } from "@/features/live/hostGameTypes";
import { LiveGameLinks } from "./LiveGameLinks";
import { LiveGameStatus } from "./LiveGameStatus";

const runningGameTitle = vi.fn<() => Promise<RunningGameSummary | null>>();
vi.mock("@/features/live/queries", () => ({
  runningGameTitle: () => runningGameTitle(),
}));
let pathname = "/nights";
vi.mock("next/navigation", () => ({ usePathname: () => pathname }));

const game = { title: "Thursday quiz", stage: "Round 2 of 4" };

describe("LiveGameLinks", () => {
  beforeEach(() => {
    pathname = "/nights";
  });

  it("in the header: Live and the stage, leading back to the host controls, with no venue screen link", () => {
    render(<LiveGameLinks game={game} layout="header" />);
    const link = screen.getByRole("link", { name: /Live\s*Round 2 of 4: Thursday quiz, open the host controls/ });
    expect(link).toHaveAttribute("href", "/live/game");
    expect(screen.queryByRole("link", { name: /venue screen/ })).not.toBeInTheDocument();
  });

  it("on the host controls it marks where you are instead of linking to the same page", () => {
    pathname = "/live/game";
    render(<LiveGameLinks game={game} layout="header" />);
    expect(screen.queryByRole("link")).not.toBeInTheDocument();
    expect(screen.getByText(/Thursday quiz, the host controls/).closest("[aria-current]")).toHaveAttribute("aria-current", "page");
  });

  it("on phones: a live bar, with the way back to Nights while on the host controls", () => {
    pathname = "/live/game";
    render(<LiveGameLinks game={game} layout="strip" />);
    expect(screen.getByText("Live: Thursday quiz")).toHaveClass("truncate");
    expect(screen.getByText("Round 2 of 4")).toHaveClass("shrink-0");
    expect(screen.getByRole("link", { name: "Nights" })).toHaveAttribute("href", "/nights");
  });
});

describe("LiveGameStatus", () => {
  it("shows the running night's stage", async () => {
    runningGameTitle.mockResolvedValue(game);
    render(await LiveGameStatus({ layout: "header" }) as React.ReactElement);
    expect(screen.getByText("Round 2 of 4")).toBeInTheDocument();
  });

  it("shows nothing when no night is live", async () => {
    runningGameTitle.mockResolvedValue(null);
    expect(await LiveGameStatus({ layout: "strip" })).toBeNull();
  });
});
