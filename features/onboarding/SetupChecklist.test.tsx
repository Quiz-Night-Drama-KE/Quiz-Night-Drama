import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { FirstRunPanel } from "./FirstRunPanel";

vi.mock("./actions", () => ({ createNight: vi.fn() }));
vi.mock("@/features/import/actions", () => ({ importQuiz: vi.fn(), listLibraryQuestionTexts: vi.fn(), suggestMissingAnswers: vi.fn() }));
vi.mock("@/features/import/parseFile", () => ({ parseFile: vi.fn() }));

describe("FirstRunPanel", () => {
  it("opens the import right on Plan", async () => {
    render(<FirstRunPanel venues={[]} />);
    await userEvent.click(screen.getByRole("button", { name: /Import past quizzes/ }));
    expect(await screen.findByRole("dialog", { name: "Import past quizzes" })).toBeInTheDocument();
  });

  it("opens the new night form", async () => {
    render(<FirstRunPanel venues={[]} />);
    await userEvent.click(screen.getByRole("button", { name: /Plan your first night/ }));
    expect(await screen.findByRole("dialog", { name: "New quiz night" })).toBeInTheDocument();
  });

  it("links to the users page to invite the team", () => {
    render(<FirstRunPanel venues={[]} />);
    expect(screen.getByRole("link", { name: /Invite your team/ })).toHaveAttribute("href", "/users");
  });
});
