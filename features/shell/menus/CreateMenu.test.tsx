import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { CreateMenu } from "./CreateMenu";

vi.mock("@/features/nights/actions", () => ({ createNight: vi.fn() }));
vi.mock("@/features/import/importQuiz", () => ({ importQuiz: vi.fn(), listLibraryQuestionTexts: vi.fn() }));
vi.mock("@/features/import/checks/suggestions", () => ({ suggestMissingAnswers: vi.fn(), suggestCurrentAnswer: vi.fn() }));
vi.mock("@/features/import/ai/aiReviewAction", () => ({ reviewImportWithAi: vi.fn() }));
vi.mock("@/features/import/upload/parseFile", () => ({ parseFile: vi.fn() }));
vi.mock("@/features/venues/actions", () => ({ saveVenue: vi.fn() }));
vi.mock("@/features/users/inviteActions", () => ({ inviteMember: vi.fn() }));

const openMenu = async (name = "Create") => {
  await userEvent.click(screen.getByRole("button", { name }));
  return screen.findByRole("menu");
};

describe("CreateMenu", () => {
  it("offers a Create button that lists what a host can start", async () => {
    render(<CreateMenu variant="button" venues={[]} canInvite />);
    await openMenu();
    expect(screen.getAllByRole("menuitem").map((item) => item.textContent)).toEqual(["New quiz night", "Import past quizzes", "Add venue", "Invite a teammate"]);
  });

  it("leaves out Invite for anyone but the owner", async () => {
    render(<CreateMenu variant="button" venues={[]} canInvite={false} />);
    await openMenu();
    expect(screen.queryByRole("menuitem", { name: "Invite a teammate" })).not.toBeInTheDocument();
    expect(screen.getAllByRole("menuitem")).toHaveLength(3);
  });

  it.each([
    ["New quiz night", "New quiz night"],
    ["Import past quizzes", "Import past quizzes"],
    ["Add venue", "Add a venue"],
    ["Invite a teammate", "Invite someone"],
  ])("opens %s in place, and focus comes back to Create when it closes", async (item, dialog) => {
    render(<CreateMenu variant="button" venues={[]} canInvite />);
    await openMenu();
    await userEvent.click(screen.getByRole("menuitem", { name: item }));
    expect(await screen.findByRole("dialog", { name: dialog })).toBeInTheDocument();

    await userEvent.keyboard("{Escape}");
    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
    expect(screen.getByRole("button", { name: "Create" })).toHaveFocus();
  });

  it("works from the keyboard", async () => {
    render(<CreateMenu variant="button" venues={[]} canInvite />);
    screen.getByRole("button", { name: "Create" }).focus();
    await userEvent.keyboard("{Enter}");
    expect(await screen.findByRole("menu")).toBeInTheDocument();
    // Base UI moves focus into the menu a frame after it opens.
    await waitFor(() => expect(screen.getByRole("menuitem", { name: "New quiz night" })).toHaveFocus());
    await userEvent.keyboard("{ArrowDown}{ArrowDown}{Enter}");
    expect(await screen.findByRole("dialog", { name: "Add a venue" })).toBeInTheDocument();
  });

  it("is a round, named floating button on phones, taking the WhatsApp button's stacking slot", async () => {
    render(<CreateMenu variant="fab" venues={[]} canInvite />);
    const fab = screen.getByRole("button", { name: "Create" });
    expect(fab).toHaveAttribute("data-slot", "primary-fab");
    expect(fab).toHaveClass("min-[860px]:hidden", "size-14");
    await openMenu();
    expect(screen.getAllByRole("menuitem")).toHaveLength(4);
  });

  it("makes menu items at least 44px tall on touch screens", async () => {
    render(<CreateMenu variant="fab" venues={[]} canInvite />);
    await openMenu();
    expect(screen.getByRole("menuitem", { name: "Add venue" })).toHaveClass("pointer-coarse:min-h-11");
  });
});
