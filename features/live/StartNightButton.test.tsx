import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { StartNightButton } from "./StartNightButton";

const startGame = vi.fn<(nightId: string, limits: { maxTeams: string; playersPerTeam: string }) => Promise<{ error?: string }>>();
const push = vi.fn();
vi.mock("next/navigation", () => ({ useRouter: () => ({ push }) }));
vi.mock("./actions", () => ({ startGame: (nightId: string, limits: { maxTeams: string; playersPerTeam: string }) => startGame(nightId, limits) }));

describe("StartNightButton", () => {
  beforeEach(() => {
    startGame.mockReset().mockResolvedValue({});
    push.mockReset();
  });

  it("asks for optional team limits before going live", async () => {
    render(<StartNightButton nightId="n1" />);
    await userEvent.click(screen.getByRole("button", { name: "Start this night" }));
    expect(screen.getByRole("dialog", { name: "Before you go live" })).toBeInTheDocument();
    expect(startGame).not.toHaveBeenCalled();

    await userEvent.type(screen.getByLabelText("Most teams"), "12");
    await userEvent.type(screen.getByLabelText("Players per team"), "6");
    await userEvent.click(screen.getByRole("button", { name: "Start the night" }));
    await waitFor(() => expect(startGame).toHaveBeenCalledWith("n1", { maxTeams: "12", playersPerTeam: "6" }));
  });

  it("starts with no limits when both are left blank", async () => {
    render(<StartNightButton nightId="n1" />);
    await userEvent.click(screen.getByRole("button", { name: "Start this night" }));
    await userEvent.click(screen.getByRole("button", { name: "Start the night" }));
    await waitFor(() => expect(startGame).toHaveBeenCalledWith("n1", { maxTeams: "", playersPerTeam: "" }));
    await waitFor(() => expect(push).toHaveBeenCalledWith("/live/game"));
  });

  it("keeps the dialog open and shows the error when starting fails", async () => {
    startGame.mockResolvedValue({ error: "Another game is already running. End it first." });
    render(<StartNightButton nightId="n1" />);
    await userEvent.click(screen.getByRole("button", { name: "Start this night" }));
    await userEvent.click(screen.getByRole("button", { name: "Start the night" }));
    expect(await screen.findByText("Another game is already running. End it first.")).toBeInTheDocument();
    expect(screen.getByRole("dialog")).toBeInTheDocument();
    expect(push).not.toHaveBeenCalled();
  });

  it("asks before Cancel throws away team limits", async () => {
    render(<StartNightButton nightId="n1" />);
    await userEvent.click(screen.getByRole("button", { name: "Start this night" }));
    await userEvent.type(screen.getByLabelText("Most teams"), "12");
    await userEvent.click(screen.getByRole("button", { name: "Cancel" }));
    await userEvent.click(await screen.findByRole("button", { name: "Keep editing" }));
    expect(screen.getByLabelText("Most teams")).toHaveValue(12);
  });

  it("fills the limits from the venue's defaults, which the host can change or clear", async () => {
    render(<StartNightButton nightId="n1" defaultMaxTeams={14} defaultPlayersPerTeam={5} />);
    await userEvent.click(screen.getByRole("button", { name: "Start this night" }));
    expect(screen.getByLabelText("Most teams")).toHaveValue(14);
    expect(screen.getByLabelText("Players per team")).toHaveValue(5);

    await userEvent.clear(screen.getByLabelText("Most teams"));
    await userEvent.clear(screen.getByLabelText("Players per team"));
    await userEvent.type(screen.getByLabelText("Players per team"), "6");
    await userEvent.click(screen.getByRole("button", { name: "Start the night" }));
    await waitFor(() => expect(startGame).toHaveBeenCalledWith("n1", { maxTeams: "", playersPerTeam: "6" }));
  });

  it("starts with the venue's defaults untouched, and closes without a discard prompt", async () => {
    render(<StartNightButton nightId="n1" defaultMaxTeams={14} />);
    await userEvent.click(screen.getByRole("button", { name: "Start this night" }));
    expect(screen.getByLabelText("Players per team")).toHaveValue(null);
    await userEvent.click(screen.getByRole("button", { name: "Cancel" }));
    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
    expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument();

    await userEvent.click(screen.getByRole("button", { name: "Start this night" }));
    await userEvent.click(screen.getByRole("button", { name: "Start the night" }));
    await waitFor(() => expect(startGame).toHaveBeenCalledWith("n1", { maxTeams: "14", playersPerTeam: "" }));
  });
});
