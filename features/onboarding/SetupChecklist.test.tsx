import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { resetDismissalsForTests } from "./dismissals";
import { SETUP_LATER_KEY, SetupChecklist } from "./SetupChecklist";
import { tourDismissedKey } from "./WelcomeTour";
import type { SetupState } from "./setup";

const USER_ID = "00000000-0000-4000-8000-000000000001";

vi.mock("@/features/nights/actions", () => ({ createNight: vi.fn() }));
vi.mock("@/features/import/importQuiz", () => ({ importQuiz: vi.fn(), listLibraryQuestionTexts: vi.fn() }));
vi.mock("@/features/import/checks/suggestions", () => ({ suggestMissingAnswers: vi.fn(), suggestCurrentAnswer: vi.fn() }));
vi.mock("@/features/import/ai/aiReviewAction", () => ({ reviewImportWithAi: vi.fn() }));
vi.mock("@/features/import/upload/parseFile", () => ({ parseFile: vi.fn() }));
vi.mock("@/features/venues/actions", () => ({ saveVenue: vi.fn() }));
vi.mock("@/features/users/inviteActions", () => ({ inviteMember: vi.fn() }));
const dismissSetupChecklist = vi.fn<() => Promise<{ error?: string }>>();
vi.mock("./actions", () => ({ dismissSetupChecklist: () => dismissSetupChecklist() }));

const NOTHING_DONE: SetupState = { hasVenue: false, hasImport: false, hasTeam: false, hasNight: false };

const stepNamed = (title: string) => screen.getByRole("heading", { name: title }).closest("li")!;

describe("SetupChecklist", () => {
  beforeEach(() => {
    dismissSetupChecklist.mockReset().mockResolvedValue({});
    localStorage.clear();
    sessionStorage.clear();
    resetDismissalsForTests();
    // The checklist waits until the welcome tour has been closed.
    localStorage.setItem(tourDismissedKey(USER_ID), "1");
  });

  it("lists the four steps in order, each with its action", () => {
    render(<SetupChecklist state={NOTHING_DONE} venues={[]} canInvite userId={USER_ID} />);
    const steps = within(screen.getAllByRole("list")[0]).getAllByRole("heading").map((heading) => heading.textContent);
    expect(steps).toEqual(["Add your venues", "Import past quizzes", "Invite your team", "Plan your first night"]);
    for (const name of ["Add venue", "Import quizzes", "Invite teammate", "Plan a night"]) {
      expect(screen.getByRole("button", { name })).toBeInTheDocument();
    }
    expect(screen.getByText(/0 of 4 done/)).toBeInTheDocument();
  });

  it.each([
    ["Add your venues", { hasVenue: true }, "Add venue"],
    ["Import past quizzes", { hasImport: true }, "Import quizzes"],
    ["Invite your team", { hasTeam: true }, "Invite teammate"],
    ["Plan your first night", { hasNight: true }, "Plan a night"],
  ] as const)("marks %s done with text, not colour alone, and drops its button", (title, done, buttonName) => {
    render(<SetupChecklist state={{ ...NOTHING_DONE, ...done }} venues={[]} canInvite userId={USER_ID} />);
    expect(within(stepNamed(title)).getByText("Done")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: buttonName })).not.toBeInTheDocument();
    expect(screen.getByText(/1 of 4 done/)).toBeInTheDocument();
  });

  it("counts the steps that are done", () => {
    render(<SetupChecklist state={{ ...NOTHING_DONE, hasVenue: true, hasNight: true }} venues={[]} canInvite userId={USER_ID} />);
    expect(screen.getByText(/2 of 4 done/)).toBeInTheDocument();
  });

  it("is a pop-up, not a section of the page", () => {
    render(<SetupChecklist state={NOTHING_DONE} venues={[]} canInvite userId={USER_ID} />);
    expect(screen.getByRole("dialog", { name: "Get set up" })).toBeInTheDocument();
  });

  it("waits for the welcome tour to be closed", () => {
    localStorage.clear();
    resetDismissalsForTests();
    render(<SetupChecklist state={NOTHING_DONE} venues={[]} canInvite userId={USER_ID} />);
    expect(screen.queryByRole("dialog", { name: "Get set up" })).not.toBeInTheDocument();
  });

  it("Later closes it until the next visit, without hiding it for the organization", async () => {
    const { unmount } = render(<SetupChecklist state={NOTHING_DONE} venues={[]} canInvite userId={USER_ID} />);
    await userEvent.click(screen.getByRole("button", { name: "Later" }));
    await waitFor(() => expect(screen.queryByRole("dialog", { name: "Get set up" })).not.toBeInTheDocument());
    expect(sessionStorage.getItem(SETUP_LATER_KEY)).toBe("1");
    expect(dismissSetupChecklist).not.toHaveBeenCalled();
    unmount();
    render(<SetupChecklist state={NOTHING_DONE} venues={[]} canInvite userId={USER_ID} />);
    expect(screen.queryByRole("dialog", { name: "Get set up" })).not.toBeInTheDocument();
  });

  it("opens each step's dialog from the pop-up", async () => {
    render(<SetupChecklist state={NOTHING_DONE} venues={[]} canInvite userId={USER_ID} />);
    for (const [button, dialog] of [
      ["Add venue", "Add a venue"],
      ["Import quizzes", "Import past quizzes"],
      ["Invite teammate", "Invite someone"],
      ["Plan a night", "New quiz night"],
    ]) {
      await userEvent.click(screen.getByRole("button", { name: button }));
      expect(await screen.findByRole("dialog", { name: dialog })).toBeInTheDocument();
      await userEvent.keyboard("{Escape}");
      await waitFor(() => expect(screen.queryByRole("dialog", { name: dialog })).not.toBeInTheDocument());
      expect(screen.getByRole("dialog", { name: "Get set up" })).toBeInTheDocument();
    }
  });

  it("tells people who aren't the owner to ask the owner to invite", () => {
    render(<SetupChecklist state={NOTHING_DONE} venues={[]} canInvite={false} userId={USER_ID} />);
    expect(screen.queryByRole("button", { name: "Invite teammate" })).not.toBeInTheDocument();
    expect(within(stepNamed("Invite your team")).getByText(/Ask your organization’s owner/)).toBeInTheDocument();
  });

  it("hides for the organization when the host dismisses it", async () => {
    render(<SetupChecklist state={NOTHING_DONE} venues={[]} canInvite userId={USER_ID} />);
    await userEvent.click(screen.getByRole("button", { name: "Hide checklist" }));
    await waitFor(() => expect(screen.queryByRole("dialog", { name: "Get set up" })).not.toBeInTheDocument());
    expect(dismissSetupChecklist).toHaveBeenCalledTimes(1);
  });

  it("stays and says so when hiding fails", async () => {
    dismissSetupChecklist.mockResolvedValue({ error: "The checklist couldn’t be hidden. Try again." });
    render(<SetupChecklist state={NOTHING_DONE} venues={[]} canInvite userId={USER_ID} />);
    await userEvent.click(screen.getByRole("button", { name: "Hide checklist" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("couldn’t be hidden");
    expect(screen.getByRole("dialog", { name: "Get set up" })).toBeInTheDocument();
  });
});
