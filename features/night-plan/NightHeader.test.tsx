import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import type { NightPlan } from "./queries";

const deleteNight = vi.fn(async (_id: string) => ({}));
vi.mock("./actions", () => ({ deleteNight: (id: string) => deleteNight(id), updateNight: vi.fn() }));
vi.mock("@/features/live/actions", () => ({ startGame: vi.fn(async () => ({})) }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn(), refresh: vi.fn() }) }));
vi.mock("@/features/nights/duplicateAction", () => ({ duplicateNight: vi.fn() }));
vi.mock("@/features/nights/create/NightDetailsForm", () => ({ NightDetailsForm: () => <p>Details form</p> }));

const { NightHeader } = await import("./NightHeader");
const { DuplicateNightProvider } = await import("@/features/nights/create/DuplicateNight");

const plan = {
  id: "n1",
  title: "Ballpoint, Fri 27 Nov 2026",
  venue: "Ballpoint",
  nightDate: "2026-11-27",
  questionSeconds: 30,
  finalBonus: false, checkinTone: "playful",
  status: "draft",
  rounds: [],
  pending: [],
  unreadableCount: 0,
  readiness: { plannedCount: 10, questionCount: 10, pendingCount: 0, shortRoundCount: 0, blocker: "", label: "Ready", labelTone: "success" },
} as unknown as NightPlan;

describe("NightHeader", () => {
  it("shows Go live as the one button, with Edit details and Delete behind the ⋮ menu", async () => {
    render(<NightHeader plan={plan} venues={[]} />);
    expect(screen.getByRole("button", { name: "Go live" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Edit details" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Delete" })).not.toBeInTheDocument();

    await userEvent.click(screen.getByRole("button", { name: "More actions for this night" }));
    await userEvent.click(await screen.findByRole("menuitem", { name: "Edit details" }));
    expect(await screen.findByRole("dialog", { name: "Edit quiz night details" })).toBeInTheDocument();
  });

  it("shows whether the night can go live, once it has rounds", () => {
    const { unmount } = render(<NightHeader plan={plan} venues={[]} />);
    expect(screen.queryByText("Ready")).not.toBeInTheDocument();
    unmount();
    render(<NightHeader plan={{ ...plan, rounds: [{ id: "r1", questions: [] }] } as unknown as NightPlan} venues={[]} />);
    expect(screen.getByText("Ready")).toBeInTheDocument();
  });

  it("duplicates the night from the ⋮ menu", async () => {
    render(
      <DuplicateNightProvider venues={[]}>
        <NightHeader plan={plan} venues={[]} />
      </DuplicateNightProvider>,
    );
    await userEvent.click(screen.getByRole("button", { name: "More actions for this night" }));
    await userEvent.click(await screen.findByRole("menuitem", { name: "Duplicate" }));
    expect(await screen.findByRole("dialog", { name: `Duplicate “${plan.title}”` })).toBeInTheDocument();
  });

  it("deletes the night after asking", async () => {
    render(<NightHeader plan={plan} venues={[]} />);
    await userEvent.click(screen.getByRole("button", { name: "More actions for this night" }));
    await userEvent.click(await screen.findByRole("menuitem", { name: "Delete" }));
    const confirm = await screen.findByRole("alertdialog", { name: `Delete “${plan.title}”?` });
    await userEvent.click(within(confirm).getByRole("button", { name: "Delete quiz night" }));
    expect(deleteNight).toHaveBeenCalledWith("n1");
  });
});
