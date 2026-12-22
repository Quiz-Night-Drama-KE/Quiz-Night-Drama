import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { HelpButton, SETUP_LATER_KEY } from "./HelpButton";
import { resetDismissalsForTests } from "./dismissals";
import { resetTourForTests, tourDismissedKey } from "./WelcomeTour";
import type { SetupState } from "./setup";

vi.mock("@/features/nights/actions", () => ({ createNight: vi.fn() }));
vi.mock("@/features/import/importQuiz", () => ({ importQuiz: vi.fn(), listLibraryQuestionTexts: vi.fn() }));
vi.mock("@/features/import/checks/suggestions", () => ({ suggestMissingAnswers: vi.fn(), suggestCurrentAnswer: vi.fn() }));
vi.mock("@/features/import/ai/aiReviewAction", () => ({ reviewImportWithAi: vi.fn() }));
vi.mock("@/features/import/upload/parseFile", () => ({ parseFile: vi.fn() }));
vi.mock("@/features/venues/actions", () => ({ saveVenue: vi.fn() }));
vi.mock("@/features/users/inviteActions", () => ({ inviteMember: vi.fn() }));
const restoreSetupChecklist = vi.fn<() => Promise<{ error?: string }>>();
vi.mock("./actions", () => ({ dismissSetupChecklist: vi.fn(), restoreSetupChecklist: () => restoreSetupChecklist() }));
const refresh = vi.fn();
vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh, push: vi.fn() }), usePathname: () => "/nights" }));

const USER_ID = "00000000-0000-4000-8000-000000000001";
const NOTHING_DONE: SetupState = { hasVenue: false, hasImport: false, hasTeam: false, hasNight: false };
const SETUP = { state: { ...NOTHING_DONE, hasVenue: true }, venues: [], canInvite: true };
const help = () => screen.queryByRole("region", { name: "Help" });
const toggle = () => screen.getByRole("button", { name: /^Help/ });

describe("HelpButton", () => {
  beforeEach(() => {
    localStorage.clear();
    sessionStorage.clear();
    resetDismissalsForTests();
    resetTourForTests();
    localStorage.setItem(tourDismissedKey(USER_ID), "1");
    restoreSetupChecklist.mockReset().mockResolvedValue({});
    refresh.mockReset();
  });

  it("opens by itself once the tour is closed, with progress on the button only while it's closed", async () => {
    render(<HelpButton userId={USER_ID} setup={SETUP} />);
    expect(toggle()).toHaveAttribute("aria-expanded", "true");
    expect(toggle()).toHaveAccessibleName("Help");
    expect(screen.getByRole("region", { name: "Get set up" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Take the tour" })).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Close help" }));
    expect(toggle()).toHaveAccessibleName("Help, 1/4 setup steps done");
  });

  it("keeps “You’re all set” up after the last step hides the checklist, until it's closed", async () => {
    const ALL_DONE = { ...SETUP, state: { hasVenue: true, hasImport: true, hasTeam: true, hasNight: true } };
    const { rerender } = render(<HelpButton userId={USER_ID} setup={SETUP} />);
    rerender(<HelpButton userId={USER_ID} setup={ALL_DONE} />);
    rerender(<HelpButton userId={USER_ID} setup={null} />);
    expect(screen.getByRole("heading", { name: "You’re all set!" })).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Close help" }));
    expect(help()).not.toBeInTheDocument();
    await userEvent.click(toggle());
    expect(screen.getByRole("heading", { name: "Need a hand?" })).toBeInTheDocument();
  });

  it("waits for the welcome tour to close", () => {
    localStorage.clear();
    resetDismissalsForTests();
    render(<HelpButton userId={USER_ID} setup={SETUP} />);
    expect(help()).not.toBeInTheDocument();
  });

  it("closes for the rest of the visit, and the button opens it again", async () => {
    const { unmount } = render(<HelpButton userId={USER_ID} setup={SETUP} />);
    await userEvent.click(screen.getByRole("button", { name: "Close help" }));
    expect(help()).not.toBeInTheDocument();
    expect(sessionStorage.getItem(SETUP_LATER_KEY)).toBe("1");
    unmount();
    render(<HelpButton userId={USER_ID} setup={SETUP} />);
    expect(help()).not.toBeInTheDocument();
    await userEvent.click(toggle());
    expect(help()).toBeInTheDocument();
  });

  it("starts the tour from the panel", async () => {
    render(<HelpButton userId={USER_ID} setup={SETUP} />);
    await userEvent.click(screen.getByRole("button", { name: "Take the tour" }));
    expect(localStorage.getItem(tourDismissedKey(USER_ID))).toBeNull();
    expect(help()).not.toBeInTheDocument();
  });

  it("offers just the tour once setup is hidden, without a badge or opening by itself", async () => {
    render(<HelpButton userId={USER_ID} setup={null} />);
    expect(help()).not.toBeInTheDocument();
    expect(toggle()).toHaveAccessibleName("Help");
    await userEvent.click(toggle());
    expect(screen.getByRole("button", { name: "Take the tour" })).toBeInTheDocument();
    expect(screen.queryByRole("region", { name: "Get set up" })).not.toBeInTheDocument();
  });

  it("brings a hidden checklist back for the team, from Show setup checklist", async () => {
    render(<HelpButton userId={USER_ID} setup={null} />);
    await userEvent.click(toggle());
    await userEvent.click(screen.getByRole("button", { name: "Show setup checklist" }));
    expect(restoreSetupChecklist).toHaveBeenCalledTimes(1);
    expect(refresh).toHaveBeenCalledTimes(1);
  });

  it("shows the checklist as soon as the refreshed setup arrives", async () => {
    const { rerender } = render(<HelpButton userId={USER_ID} setup={null} />);
    await userEvent.click(toggle());
    rerender(<HelpButton userId={USER_ID} setup={SETUP} />);
    expect(screen.getByRole("region", { name: "Get set up" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Show setup checklist" })).not.toBeInTheDocument();
  });

  it("says so when the checklist can't be brought back", async () => {
    restoreSetupChecklist.mockResolvedValue({ error: "The checklist couldn’t be shown. Try again." });
    render(<HelpButton userId={USER_ID} setup={null} />);
    await userEvent.click(toggle());
    await userEvent.click(screen.getByRole("button", { name: "Show setup checklist" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("couldn’t be shown");
    expect(refresh).not.toHaveBeenCalled();
  });

  it("doesn't offer Show setup checklist while the checklist is showing", () => {
    render(<HelpButton userId={USER_ID} setup={SETUP} />);
    expect(screen.queryByRole("button", { name: "Show setup checklist" })).not.toBeInTheDocument();
  });
});
