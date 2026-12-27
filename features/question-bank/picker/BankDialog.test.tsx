import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { BankItem } from "../types";

const refresh = vi.fn();
vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh }) }));
const actions = {
  getBankOverview: vi.fn(),
  searchBank: vi.fn(),
  addFromBank: vi.fn(),
};
vi.mock("./actions", () => ({
  searchBank: (...args: unknown[]) => actions.searchBank(...args),
}));
vi.mock("../tagging/overviewActions", () => ({
  getBankOverview: () => actions.getBankOverview(),
}));
vi.mock("./addFromBankAction", () => ({
  addFromBank: (...args: unknown[]) => actions.addFromBank(...args),
}));

import { BankDialog } from "./BankDialog";

const item = (
  id: string,
  nightId: string,
  text: string,
  outOfDate: string | null = null,
): BankItem => ({
  id,
  nightId,
  text,
  type: "typeanswer",
  answer: "An answer",
  topic: "Geography",
  fromTitle: `Quiz ${nightId}`,
  fromDate: "2025-05-01",
  fromVenue: "The Arc",
  difficulty: null,
  lastUsedOn: "2025-05-01",
  outOfDate,
});

const items = [
  item("q1", "a", "Which river is the longest in Kenya?"),
  item("q2", "a", "What is the capital of Kenya?"),
  item("q3", "b", "Which lake borders Uganda and Tanzania?"),
  item("q4", "c", "Name the highest mountain in Kenya."),
];

describe("BankDialog", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    actions.getBankOverview.mockResolvedValue({
      topics: [{ name: "Geography", count: 4 }],
      untagged: 12,
      unchecked: 0,
      venues: ["The Arc"],
      hasNoVenue: true,
      years: ["2025"],
    });
    actions.searchBank.mockResolvedValue({ items, nightTexts: [] });
    actions.addFromBank.mockResolvedValue({ added: 2 });
  });

  it("searches all past questions whatever the round's topic, shuffles to fill the room left, and adds the picks", async () => {
    render(
      <BankDialog
        nightId="night-1"
        roundId="round-1"
        topic="Geography"
        room={2}
      />,
    );
    await userEvent.click(
      screen.getByRole("button", { name: "Pick from your questions" }),
    );
    const dialog = await screen.findByRole("dialog", {
      name: "Pick from your questions",
    });
    await waitFor(() =>
      expect(actions.searchBank).toHaveBeenCalledWith(
        "night-1",
        expect.objectContaining({ topic: undefined }),
      ),
    );
    // No link away to the Questions page: leaving would lose the ticks.
    expect(within(dialog).queryByRole("link")).not.toBeInTheDocument();
    expect(within(dialog).getByText("0 of 2 chosen")).toBeInTheDocument();

    await userEvent.click(
      within(dialog).getByRole("button", { name: "Shuffle 2" }),
    );
    const checked = within(dialog)
      .getAllByRole("checkbox")
      .filter((box) => box.getAttribute("aria-checked") === "true");
    expect(checked).toHaveLength(2);
    expect(within(dialog).getByText("2 of 2 chosen")).toBeInTheDocument();

    await userEvent.click(
      within(dialog).getByRole("button", { name: "Add 2 questions" }),
    );
    await waitFor(() =>
      expect(actions.addFromBank).toHaveBeenCalledWith(
        "night-1",
        "round-1",
        expect.any(Array),
      ),
    );
    expect(actions.addFromBank.mock.calls[0][2]).toHaveLength(2);
    expect(refresh).toHaveBeenCalled();
  });

  it("fills the round from few past nights, and says when there aren't enough questions", async () => {
    render(<BankDialog nightId="night-1" roundId="round-1" topic="Geography" room={6} />);
    await userEvent.click(screen.getByRole("button", { name: "Pick from your questions" }));
    const dialog = await screen.findByRole("dialog", { name: "Pick from your questions" });
    await waitFor(() => expect(within(dialog).getByRole("button", { name: "Shuffle 6" })).toBeEnabled());
    await userEvent.click(within(dialog).getByRole("button", { name: "Shuffle 6" }));
    const checked = within(dialog)
      .getAllByRole("checkbox")
      .filter((box) => box.getAttribute("aria-checked") === "true");
    expect(checked).toHaveLength(4);
    expect(within(dialog).getByText(/Only 4 questions could be picked: that’s all that match/)).toBeInTheDocument();
  });

  it("won't let more questions be ticked than the round has room for", async () => {
    render(
      <BankDialog
        nightId="night-1"
        roundId="round-1"
        topic="Geography"
        room={1}
      />,
    );
    await userEvent.click(
      screen.getByRole("button", { name: "Pick from your questions" }),
    );
    const dialog = await screen.findByRole("dialog", {
      name: "Pick from your questions",
    });
    const boxes = await within(dialog).findAllByRole("checkbox");
    await userEvent.click(boxes[0]);
    expect(
      within(dialog)
        .getAllByRole("checkbox")
        .filter(
          (box) =>
            box.hasAttribute("data-disabled") ||
            box.getAttribute("aria-disabled") === "true",
        ),
    ).toHaveLength(3);
  });
});

describe("BankDialog search", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    actions.getBankOverview.mockResolvedValue({
      topics: [{ name: "Geography", count: 4 }],
      untagged: 0,
      unchecked: 0,
      venues: ["The Arc"],
      hasNoVenue: false,
      years: ["2025"],
    });
    actions.searchBank.mockResolvedValue({ items, nightTexts: [] });
  });

  it("has no topic field, offers a type filter, searches by words, and groups results by night", async () => {
    render(
      <BankDialog
        nightId="night-1"
        roundId="round-1"
        topic="Geography"
        room={2}
      />,
    );
    await userEvent.click(
      screen.getByRole("button", { name: "Pick from your questions" }),
    );
    const dialog = await screen.findByRole("dialog", {
      name: "Pick from your questions",
    });
    expect(within(dialog).queryByLabelText("Topic")).not.toBeInTheDocument();
    await userEvent.click(
      within(dialog).getByRole("button", { name: /Filters/ }),
    );
    expect(await screen.findByLabelText("Venue")).toBeInTheDocument();
    expect(screen.getByLabelText("Type")).toBeInTheDocument();
    await userEvent.keyboard("{Escape}");
    await userEvent.type(
      within(dialog).getByLabelText("Search questions and answers"),
      "Nairobi",
    );
    await waitFor(() =>
      expect(actions.searchBank).toHaveBeenLastCalledWith(
        "night-1",
        expect.objectContaining({ topic: undefined, keyword: "Nairobi" }),
      ),
    );
    expect(
      await within(dialog).findByRole("region", { name: "Quiz a" }),
    ).toBeInTheDocument();
  });
});

describe("BankDialog out-of-date questions", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    actions.getBankOverview.mockResolvedValue({
      topics: [],
      untagged: 0,
      unchecked: 40,
      venues: [],
      hasNoVenue: false,
      years: [],
    });
    actions.searchBank.mockResolvedValue({
      items: [
        item(
          "q9",
          "a",
          "Who is the current Miss Universe?",
          "Miss Universe changes every year.",
        ),
      ],
      nightTexts: [],
    });
  });

  it("flags out-of-date questions, with the reason a tap away, and no AI button", async () => {
    render(
      <BankDialog
        nightId="night-1"
        roundId="round-1"
        topic="General Knowledge"
        room={2}
      />,
    );
    await userEvent.click(
      screen.getByRole("button", { name: "Pick from your questions" }),
    );
    const dialog = await screen.findByRole("dialog", {
      name: "Pick from your questions",
    });
    await userEvent.click(await within(dialog).findByText("May be out of date"));
    expect(
      await screen.findByText(/Miss Universe changes every year\./),
    ).toBeInTheDocument();
    // Nothing to click: AI does it on its own.
    expect(within(dialog).queryByRole("button", { name: /Check for out-of-date|Sort with AI/ })).not.toBeInTheDocument();
  });
});
