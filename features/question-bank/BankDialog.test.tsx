import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { BankItem } from "./types";

const refresh = vi.fn();
vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh }) }));
const actions = {
  getBankOverview: vi.fn(),
  searchBank: vi.fn(),
  addFromBank: vi.fn(),
};
vi.mock("./actions", () => ({
  getBankOverview: () => actions.getBankOverview(),
  searchBank: (...args: unknown[]) => actions.searchBank(...args),
  addFromBank: (...args: unknown[]) => actions.addFromBank(...args),
}));
const checkOutOfDateQuestions = vi.fn();
vi.mock("./tagActions", () => ({
  tagQuestionTopics: vi.fn(),
  checkOutOfDateQuestions: () => checkOutOfDateQuestions(),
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

  it("searches the round's topic, shuffles to fill the room left, and adds the picks", async () => {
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
        expect.objectContaining({ topic: "Geography" }),
      ),
    );
    expect(
      await within(dialog).findByText("12 past questions have no topic yet"),
    ).toBeInTheDocument();

    await userEvent.click(
      within(dialog).getByRole("button", { name: "Shuffle 2" }),
    );
    const checked = within(dialog)
      .getAllByRole("checkbox")
      .filter((box) => box.getAttribute("aria-checked") === "true");
    expect(checked).toHaveLength(2);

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

  it("keeps a specific round on its own topic, with no topic field, and groups results by night", async () => {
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
      within(dialog).getByRole("button", { name: /More filters/ }),
    );
    expect(within(dialog).getByLabelText("Venue")).toBeInTheDocument();
    await userEvent.type(
      within(dialog).getByLabelText("Words in the question or answer"),
      "Nairobi",
    );
    await waitFor(() =>
      expect(actions.searchBank).toHaveBeenLastCalledWith(
        "night-1",
        expect.objectContaining({ topic: "Geography", keyword: "Nairobi" }),
      ),
    );
    expect(
      await within(dialog).findByRole("region", { name: "Quiz a" }),
    ).toBeInTheDocument();
  });

  it("lets a general-knowledge round choose any topic", async () => {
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
    expect(within(dialog).getByLabelText("Topic")).toBeInTheDocument();
    await waitFor(() =>
      expect(actions.searchBank).toHaveBeenCalledWith(
        "night-1",
        expect.objectContaining({ topic: undefined }),
      ),
    );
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
    checkOutOfDateQuestions.mockResolvedValue({ checked: 40, flagged: 3 });
  });

  it("flags out-of-date questions with the reason, and checks unchecked ones with AI", async () => {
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
    expect(
      await within(dialog).findByText("May be out of date"),
    ).toBeInTheDocument();
    expect(
      within(dialog).getByText(/Miss Universe changes every year\./),
    ).toBeInTheDocument();
    expect(
      within(dialog).getByText(
        "40 past questions haven’t been checked for out-of-date answers",
      ),
    ).toBeInTheDocument();

    await userEvent.click(
      within(dialog).getByRole("button", {
        name: "Check for out-of-date questions",
      }),
    );
    expect(
      await within(dialog).findByText(
        "Checked 40 questions. 3 may be out of date and will wait for your review when used.",
      ),
    ).toBeInTheDocument();
    expect(actions.getBankOverview).toHaveBeenCalledTimes(2);
  });
});
