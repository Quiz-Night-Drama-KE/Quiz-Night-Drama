import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { WORKPLACE_CHECKINS } from "@/lib/live/checkinSets";
import type { PlannedRound } from "../queries";
import { CheckinsSection } from "./CheckinsSection";

const actions = vi.hoisted(() => ({ setCheckinTone: vi.fn(async () => ({})), saveRoundCheckin: vi.fn(async () => ({})) }));
vi.mock("./checkinActions", () => actions);
vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh: vi.fn() }) }));

const custom = { question: "Coffee count?", answers: ["0", "1", "2", "Lost count"] as [string, string, string, string] };
const rounds = [
  { id: "r1", number: 1, topic: "Sport", checkin: null, questions: [] },
  { id: "r2", number: 2, topic: "Music", checkin: custom, questions: [] },
] as unknown as PlannedRound[];

beforeEach(() => vi.clearAllMocks());

describe("CheckinsSection", () => {
  it("previews the check-in after each round, marking the host's own", () => {
    render(<CheckinsSection nightId="n1" tone="workplace" rounds={rounds} />);
    const list = screen.getByRole("list", { name: "Check-ins after each round" });
    const items = within(list).getAllByRole("listitem").filter((item) => item.parentElement === list);
    expect(items).toHaveLength(2);
    expect(WORKPLACE_CHECKINS.some((checkin) => items[0].textContent?.includes(checkin.question))).toBe(true);
    expect(items[1]).toHaveTextContent("After round 2: MusicYour own");
    expect(items[1]).toHaveTextContent("Coffee count?");
    // Answers are lettered A, B, C… in a plain list, not pills.
    const answers = within(items[1]).getByRole("list", { name: "Answers" });
    expect(answers.tagName).toBe("OL");
    expect(within(answers).getAllByRole("listitem")[0]).toHaveTextContent(/^A/);
  });

  it("turns check-ins off, explaining what the venue does instead", async () => {
    render(<CheckinsSection nightId="n1" tone="playful" rounds={rounds} />);
    await userEvent.click(screen.getByRole("button", { name: "Off" }));
    await waitFor(() => expect(actions.setCheckinTone).toHaveBeenCalledWith("n1", "none"));
    expect(screen.getByText(/No check-ins tonight/)).toBeInTheDocument();
    expect(screen.queryByText("Coffee count?")).not.toBeInTheDocument();
  });

  it("rewrites a round's check-in", async () => {
    render(<CheckinsSection nightId="n1" tone="playful" rounds={rounds} />);
    await userEvent.click(screen.getByRole("button", { name: "Edit the check-in after round 2" }));
    const dialog = await screen.findByRole("dialog");
    const question = within(dialog).getByLabelText(/Question/);
    await userEvent.clear(question);
    await userEvent.type(question, "Tea or coffee?");
    await userEvent.click(within(dialog).getByRole("button", { name: "Save check-in" }));
    await waitFor(() => expect(actions.saveRoundCheckin).toHaveBeenCalledWith("n1", "r2", { question: "Tea or coffee?", answers: custom.answers }));
  });

  it("puts a round back on the built-in check-in", async () => {
    render(<CheckinsSection nightId="n1" tone="playful" rounds={rounds} />);
    await userEvent.click(screen.getByRole("button", { name: "Edit the check-in after round 2" }));
    await userEvent.click(within(await screen.findByRole("dialog")).getByRole("button", { name: "Use the built-in one" }));
    await waitFor(() => expect(actions.saveRoundCheckin).toHaveBeenCalledWith("n1", "r2", null));
  });
});
