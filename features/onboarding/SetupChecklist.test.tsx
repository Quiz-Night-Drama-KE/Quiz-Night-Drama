import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { SetupChecklist } from "./SetupChecklist";
import type { SetupState } from "./setup";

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
const renderChecklist = (state: SetupState = NOTHING_DONE, canInvite = true) => render(<SetupChecklist state={state} venues={[]} canInvite={canInvite} />);
const row = (title: string) => screen.getByRole("heading", { name: new RegExp(title) }).closest("li")!;

describe("SetupChecklist", () => {
  beforeEach(() => {
    dismissSetupChecklist.mockReset().mockResolvedValue({});
  });

  it("lists the four steps in order, each with its own button", () => {
    renderChecklist();
    const titles = within(screen.getByRole("list")).getAllByRole("heading").map((heading) => heading.textContent);
    expect(titles).toEqual(["Add your venues", "Import past quizzes", "Invite your team", "Add your first night"]);
    for (const [title, button] of [
      ["Add your venues", "Add venue"],
      ["Import past quizzes", "Import"],
      ["Invite your team", "Invite"],
      ["Add your first night", "Plan"],
    ]) {
      expect(within(row(title)).getByRole("button", { name: button })).toBeInTheDocument();
    }
    expect(screen.getByText("0 of 4 done")).toBeInTheDocument();
  });

  it.each([
    ["Add your venues", { hasVenue: true }],
    ["Import past quizzes", { hasImport: true }],
    ["Invite your team", { hasTeam: true }],
    ["Add your first night", { hasNight: true }],
  ] as const)("ticks %s and strikes it through when done, saying so in text, without its button", (title, done) => {
    renderChecklist({ ...NOTHING_DONE, ...done });
    const heading = screen.getByRole("heading", { name: new RegExp(`^${title}\\s*\\(done\\)$`) });
    expect(heading).toHaveClass("line-through");
    expect(within(row(title)).queryByRole("button")).not.toBeInTheDocument();
    expect(screen.getByText("1 of 4 done")).toBeInTheDocument();
  });

  it("opens each step's dialog from its button", async () => {
    renderChecklist();
    for (const [button, dialog] of [
      ["Add venue", "Add a venue"],
      ["Import", "Import past quizzes"],
      ["Invite", "Invite someone"],
      ["Plan", "New quiz night"],
    ]) {
      await userEvent.click(screen.getByRole("button", { name: button }));
      expect(await screen.findByRole("dialog", { name: dialog })).toBeInTheDocument();
      await userEvent.keyboard("{Escape}");
      await waitFor(() => expect(screen.queryByRole("dialog", { name: dialog })).not.toBeInTheDocument());
    }
  });

  it("tells people who aren't the owner to ask the owner to invite", () => {
    renderChecklist(NOTHING_DONE, false);
    expect(within(row("Invite your team")).queryByRole("button")).not.toBeInTheDocument();
    expect(within(row("Invite your team")).getByText("Ask the owner")).toBeInTheDocument();
  });

  it("says You're all set once every step is done, and remembers it as finished", async () => {
    renderChecklist({ hasVenue: true, hasImport: true, hasTeam: true, hasNight: true });
    expect(screen.getByRole("region", { name: "You’re all set!" })).toBeInTheDocument();
    await waitFor(() => expect(dismissSetupChecklist).toHaveBeenCalledTimes(1));
  });

  it("doesn't mark an unfinished checklist as finished", () => {
    renderChecklist({ ...NOTHING_DONE, hasVenue: true });
    expect(dismissSetupChecklist).not.toHaveBeenCalled();
  });

  it("makes only the next step's button the primary one; the rest are quiet links", () => {
    renderChecklist({ ...NOTHING_DONE, hasVenue: true });
    expect(screen.getByRole("button", { name: "Import" })).not.toHaveAttribute("data-variant", "link");
    for (const name of ["Invite", "Plan"]) {
      expect(screen.getByRole("button", { name }).className).toMatch(/text-link/);
    }
    expect(screen.getByRole("button", { name: "Import" }).className).not.toMatch(/text-link/);
  });
});
