import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { StartNightButton } from "./StartNightButton";

const startGame = vi.fn<(nightId: string, limits: { maxTeams: string; playersPerTeam: string; questionSeconds: string }) => Promise<{ error?: string }>>();
const push = vi.fn();
vi.mock("next/navigation", () => ({ useRouter: () => ({ push }) }));
vi.mock("../actions", () => ({ startGame: (nightId: string, limits: { maxTeams: string; playersPerTeam: string; questionSeconds: string }) => startGame(nightId, limits) }));

describe("StartNightButton", () => {
  beforeEach(() => {
    startGame.mockReset().mockResolvedValue({});
    push.mockReset();
  });

  it("asks for seconds per question (30 to start) and players per team before going live: any number of teams can join", async () => {
    render(<StartNightButton nightId="n1" />);
    await userEvent.click(screen.getByRole("button", { name: "Go live" }));
    expect(screen.getByRole("dialog", { name: "Before you go live" })).toBeInTheDocument();
    expect(startGame).not.toHaveBeenCalled();

    expect(screen.queryByLabelText("Most teams")).not.toBeInTheDocument();
    const seconds = screen.getByLabelText(/Seconds per question/);
    expect(seconds).toHaveValue(30);
    await userEvent.clear(seconds);
    await userEvent.type(seconds, "45");
    await userEvent.type(screen.getByLabelText("Players per team"), "6");
    await userEvent.click(screen.getByRole("button", { name: "Start the night" }));
    await waitFor(() => expect(startGame).toHaveBeenCalledWith("n1", { maxTeams: "", playersPerTeam: "6", questionSeconds: "45" }));
  });

  it("starts from the night's own seconds per question", async () => {
    render(<StartNightButton nightId="n1" questionSeconds={20} />);
    await userEvent.click(screen.getByRole("button", { name: "Go live" }));
    expect(screen.getByLabelText(/Seconds per question/)).toHaveValue(20);
  });

  it("starts with no limit when players per team is left blank", async () => {
    render(<StartNightButton nightId="n1" />);
    await userEvent.click(screen.getByRole("button", { name: "Go live" }));
    await userEvent.click(screen.getByRole("button", { name: "Start the night" }));
    await waitFor(() => expect(startGame).toHaveBeenCalledWith("n1", { maxTeams: "", playersPerTeam: "", questionSeconds: "30" }));
    await waitFor(() => expect(push).toHaveBeenCalledWith("/live/game"));
  });

  it("shows Going live… and stays put until the host controls load, so it can't be pressed twice", async () => {
    let finish!: (result: { error?: string }) => void;
    startGame.mockReturnValueOnce(new Promise((resolve) => (finish = resolve)));
    render(<StartNightButton nightId="n1" />);
    await userEvent.click(screen.getByRole("button", { name: "Go live" }));
    await userEvent.click(screen.getByRole("button", { name: "Start the night" }));
    const busy = await screen.findByRole("button", { name: "Going live…" });
    expect(busy).toBeDisabled();
    expect(screen.getByRole("button", { name: "Cancel" })).toBeDisabled();
    finish({});
    await waitFor(() => expect(push).toHaveBeenCalledWith("/live/game"));
    // Still open while the live page loads; the navigation replaces it.
    expect(screen.getByRole("dialog", { name: "Before you go live" })).toBeInTheDocument();
    expect(startGame).toHaveBeenCalledTimes(1);
  });

  it("keeps the dialog open and shows the error when starting fails", async () => {
    startGame.mockResolvedValue({ error: "Another game is already running. End it first." });
    render(<StartNightButton nightId="n1" />);
    await userEvent.click(screen.getByRole("button", { name: "Go live" }));
    await userEvent.click(screen.getByRole("button", { name: "Start the night" }));
    expect(await screen.findByText("Another game is already running. End it first.")).toBeInTheDocument();
    expect(screen.getByRole("dialog")).toBeInTheDocument();
    expect(push).not.toHaveBeenCalled();
  });

  it("asks before Escape throws away the players-per-team limit, but Cancel closes straight away", async () => {
    render(<StartNightButton nightId="n1" />);
    await userEvent.click(screen.getByRole("button", { name: "Go live" }));
    await userEvent.type(screen.getByLabelText("Players per team"), "6");
    await userEvent.keyboard("{Escape}");
    await userEvent.click(await screen.findByRole("button", { name: "Keep editing" }));
    expect(screen.getByLabelText("Players per team")).toHaveValue(6);

    await userEvent.click(screen.getByRole("button", { name: "Cancel" }));
    await waitFor(() => expect(screen.queryByLabelText("Players per team")).not.toBeInTheDocument());
    expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument();
  });
});

describe("StartNightButton reason in a tooltip", () => {
  it("explains on hover why the night can't go live, and tells screen readers too", async () => {
    render(<StartNightButton nightId="n1" blocker="Review 7 questions before making it live." showReason="tooltip" />);
    const button = screen.getByRole("button", { name: "Go live" });
    expect(button).toBeDisabled();
    expect(button).toHaveAccessibleDescription("Review 7 questions before making it live.");
    // No reason printed under the button: it's in the tooltip.
    expect(screen.getAllByText("Review 7 questions before making it live.")).toHaveLength(1);
    // Hovering the wrapper (a disabled button gets no hover) shows the reason in a tooltip.
    await userEvent.hover(button.parentElement as HTMLElement);
    await waitFor(() => expect(screen.getAllByText("Review 7 questions before making it live.")).toHaveLength(2));
  });

  it("goes live straight away from the night's page when it's ready", async () => {
    render(<StartNightButton nightId="n1" blocker="" showReason="tooltip" size="default" />);
    await userEvent.click(screen.getByRole("button", { name: "Go live" }));
    expect(await screen.findByRole("dialog", { name: "Before you go live" })).toBeInTheDocument();
  });
});

describe("StartNightButton blocker", () => {
  it("shows why Go live is disabled as visible text, with a link to fix it", () => {
    render(<StartNightButton nightId="n1" blocker="2 questions to review." fixHref="/somewhere/n1" />);
    expect(screen.getByRole("button", { name: "Go live" })).toBeDisabled();
    expect(screen.getByText(/2 questions to review\./)).toBeVisible();
    expect(screen.getByRole("link", { name: "Fix it" })).toHaveAttribute("href", "/somewhere/n1");
  });

  it("shows no link when there is nowhere to fix it", () => {
    render(<StartNightButton nightId="n1" blocker="Another night is live." />);
    expect(screen.getByText("Another night is live.")).toBeVisible();
    expect(screen.queryByRole("link")).not.toBeInTheDocument();
  });
});
