import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { LibraryItem } from "../types";

const refresh = vi.fn();
vi.mock("@/features/questions/fields/musicActions", () => ({ lookUpYouTubeVideo: vi.fn(async () => null) }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh }), usePathname: () => "/questions" }));
const actions = {
  updateLibraryQuestion: vi.fn(),
  keepLibraryQuestion: vi.fn(),
  deleteLibraryQuestion: vi.fn(),
  archiveLibraryQuestion: vi.fn(),
  restoreLibraryQuestion: vi.fn(),
  archiveManyLibraryQuestions: vi.fn(),
  restoreManyLibraryQuestions: vi.fn(),
  deleteArchivedQuestions: vi.fn(),
  selectAllLibraryQuestions: vi.fn(),
  applyTimelessRewrite: vi.fn(),
};
vi.mock("../libraryData/libraryActions", () => ({
  updateLibraryQuestion: (...args: unknown[]) => actions.updateLibraryQuestion(...args),
  keepLibraryQuestion: (...args: unknown[]) => actions.keepLibraryQuestion(...args),
  deleteLibraryQuestion: (...args: unknown[]) => actions.deleteLibraryQuestion(...args),
  archiveLibraryQuestion: (...args: unknown[]) => actions.archiveLibraryQuestion(...args),
  restoreLibraryQuestion: (...args: unknown[]) => actions.restoreLibraryQuestion(...args),
  archiveLibraryQuestions: (...args: unknown[]) => actions.archiveManyLibraryQuestions(...args),
  restoreLibraryQuestions: (...args: unknown[]) => actions.restoreManyLibraryQuestions(...args),
  deleteArchivedQuestions: (...args: unknown[]) => actions.deleteArchivedQuestions(...args),
  selectAllLibraryQuestions: (...args: unknown[]) => actions.selectAllLibraryQuestions(...args),
}));
vi.mock("@/features/night-plan/questionActions", () => ({
  applyTimelessRewrite: (...args: unknown[]) => actions.applyTimelessRewrite(...args),
}));

import { LibraryQuestionList } from "./LibraryQuestionList";

const item = (over: Partial<LibraryItem> = {}): LibraryItem => ({
  id: "q1",
  nightId: "n1",
  text: "What is the capital of Kenya?",
  type: "typeanswer",
  answer: "Nairobi",
  topic: "Geography",
  fromTitle: "Quiz at The Arc",
  fromDate: "2025-05-01",
  fromVenue: "The Arc",
  difficulty: "easy",
  lastUsedOn: "2025-05-01",
  lastUsedVenue: "The Arc",
  outOfDate: null,
  question: { type: "typeanswer", text: "What is the capital of Kenya?", answer: "Nairobi", alts: [] },
  timesPlayed: 12,
  percentCorrect: 83,
  rewrite: null,
  archivedAt: null,
  typeChangedAt: null,
  canDelete: false,
  ...over,
});

const flagged = item({
  id: "q2",
  text: "Who is the current president of Kenya?",
  answer: "William Ruto",
  outOfDate: "Office holders change.",
  rewrite: { question: "Who became president of Kenya in 2022?", answer: "William Ruto" },
  question: { type: "typeanswer", text: "Who is the current president of Kenya?", answer: "William Ruto", alts: [] },
  timesPlayed: 0,
  percentCorrect: null,
  difficulty: null,
});

const topics = ["Geography", "Politics"];

beforeEach(() => {
  vi.clearAllMocks();
  actions.updateLibraryQuestion.mockResolvedValue({});
  actions.keepLibraryQuestion.mockResolvedValue({});
  actions.deleteLibraryQuestion.mockResolvedValue({});
  actions.archiveLibraryQuestion.mockResolvedValue({});
  actions.restoreLibraryQuestion.mockResolvedValue({});
  actions.archiveManyLibraryQuestions.mockResolvedValue({});
  actions.restoreManyLibraryQuestions.mockResolvedValue({});
  actions.applyTimelessRewrite.mockResolvedValue({});
});

/** Opens a row's actions menu (named after the start of its question) and picks an item. */
async function chooseAction(questionStart: string, action: string) {
  await userEvent.click(screen.getByRole("button", { name: `Actions for “${questionStart}”` }));
  await userEvent.click(await screen.findByRole("menuitem", { name: action }));
}

/** Opens the editor's type dropdown, waiting out the dialog's opening animation. */
async function openTypeMenu(scope: { getByRole: typeof screen.getByRole } = screen) {
  const trigger = scope.getByRole("combobox", { name: "Question type" });
  await waitFor(async () => {
    if (trigger.getAttribute("aria-expanded") !== "true") await userEvent.click(trigger);
    expect(trigger).toHaveAttribute("aria-expanded", "true");
  });
}

/** Picks a question type from the editor's type dropdown. */
async function chooseType(name: string, scope: { getByRole: typeof screen.getByRole } = screen) {
  await openTypeMenu(scope);
  await userEvent.click(await screen.findByRole("option", { name }));
}

describe("LibraryQuestionList rows", () => {
  it("shows a compact row: number, text, type, topic, answer and an out-of-date chip", () => {
    render(<LibraryQuestionList items={[item(), flagged]} topics={topics} />);
    const rows = screen.getAllByRole("listitem");
    expect(rows).toHaveLength(2);
    expect(rows[0]).toHaveTextContent("1.What is the capital of Kenya?");
    expect(rows[0]).toHaveTextContent("Geography");
    expect(rows[0]).toHaveTextContent("Type answer");
    expect(rows[0]).toHaveTextContent("Answer: Nairobi");
    expect(within(rows[0]).getByText("Answer:", { exact: false })).toHaveClass("sr-only");
    expect(rows[0]).not.toHaveTextContent("May be out of date");
    expect(rows[1]).toHaveTextContent("2.Who is the current president of Kenya?");
    expect(rows[1]).toHaveTextContent("May be out of date");
    expect(rows[1]).not.toHaveTextContent("Office holders change.");
    expect(rows[1]).not.toHaveTextContent("Who became president of Kenya in 2022?");
    expect(screen.queryByText(/Suggested rewording/)).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Keep|Use the suggested|to fix it/ })).not.toBeInTheDocument();
  });

  it("gives type, topic and answer one icon each and no middle dots", () => {
    render(<LibraryQuestionList items={[item()]} topics={topics} />);
    const row = screen.getByRole("listitem");
    expect(row.querySelectorAll("p.text-sm svg")).toHaveLength(3);
    expect(row).not.toHaveTextContent("·");
  });

  it("shows the reason in a popover on the out-of-date chip", async () => {
    render(<LibraryQuestionList items={[flagged]} topics={topics} />);
    await userEvent.click(screen.getByRole("button", { name: "May be out of date" }));
    expect(await screen.findByText("Why it may be out of date")).toBeInTheDocument();
    expect(screen.getByText("Office holders change.")).toBeInTheDocument();
  });

  it("leaves play history and last use out of the row", () => {
    render(<LibraryQuestionList items={[item()]} topics={topics} />);
    const row = screen.getByRole("listitem");
    expect(row).not.toHaveTextContent("Played");
    expect(row).not.toHaveTextContent("83% correct");
    expect(row).not.toHaveTextContent("Last used");
    expect(row).not.toHaveTextContent("Quiz at The Arc");
  });

  it("shows played, last used and difficulty from the Details menu item", async () => {
    render(<LibraryQuestionList items={[item()]} topics={topics} />);
    await chooseAction("What is the capital of Kenya?", "Details");
    const dialog = await screen.findByRole("dialog", { name: "Question details" });
    expect(dialog).toHaveTextContent("Played12 answers, 83% correct");
    expect(dialog).toHaveTextContent("Last used");
    expect(dialog).toHaveTextContent("2025, The Arc");
    expect(dialog).toHaveTextContent("DifficultyEasy");
  });

  it("says when a question was never played or has no difficulty yet", async () => {
    render(<LibraryQuestionList items={[item({ timesPlayed: 0, percentCorrect: null, lastUsedOn: null, difficulty: null })]} topics={topics} />);
    await chooseAction("What is the capital of Kenya?", "Details");
    const dialog = await screen.findByRole("dialog", { name: "Question details" });
    expect(dialog).toHaveTextContent("Not played yet");
    expect(dialog).toHaveTextContent("Not recorded");
    expect(dialog).toHaveTextContent("Not measured yet");
  });

  it("carries the numbering on from the start number, for later pages", () => {
    render(<LibraryQuestionList items={[item(), flagged]} topics={topics} startNumber={21} />);
    const rows = screen.getAllByRole("listitem");
    expect(rows[0]).toHaveTextContent("21.What is");
    expect(rows[1]).toHaveTextContent("22.Who is");
  });

  it("keeps Edit and Archive in a menu per row, not as buttons", async () => {
    render(<LibraryQuestionList items={[item()]} topics={topics} />);
    expect(screen.queryByRole("button", { name: /^(Edit|Archive)/ })).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Actions for “What is the capital of Kenya?”" }));
    expect(await screen.findByRole("menuitem", { name: "Edit" })).toBeInTheDocument();
    expect(screen.getByRole("menuitem", { name: "Archive" })).toBeInTheDocument();
    expect(screen.queryByRole("menuitem", { name: "Delete" })).not.toBeInTheDocument();
  });

  it("names a long question's menu after its start", () => {
    render(<LibraryQuestionList items={[item({ text: "Which desert in northern Kenya borders Ethiopia and is the hottest?" })]} topics={topics} />);
    expect(screen.getByRole("button", { name: "Actions for “Which desert in northern Kenya borders E…”" })).toBeInTheDocument();
  });

  it("marks questions without a topic", () => {
    render(<LibraryQuestionList items={[item({ topic: null })]} topics={topics} />);
    expect(screen.getByText("No topic")).toBeInTheDocument();
  });
});

describe("editing", () => {
  it("puts Topic beside Question type on one row", async () => {
    render(<LibraryQuestionList items={[item()]} topics={topics} />);
    await chooseAction("What is the capital of Kenya?", "Edit");
    const type = await screen.findByRole("combobox", { name: "Question type" });
    const topic = screen.getByRole("combobox", { name: "Topic" });
    const row = type.closest(".min-\\[560px\\]\\:grid-cols-2");
    expect(row).not.toBeNull();
    expect(row).toContainElement(topic);
  });

  it("saves the edited question and topic, then refreshes", async () => {
    render(<LibraryQuestionList items={[item()]} topics={topics} />);
    await chooseAction("What is the capital of Kenya?", "Edit");
    const dialog = await screen.findByRole("dialog", { name: "Edit question" });
    const text = within(dialog).getByLabelText("Question");
    await userEvent.clear(text);
    await userEvent.type(text, "Which city is Kenya’s capital?");
    const topic = within(dialog).getByLabelText("Topic");
    await userEvent.clear(topic);
    await userEvent.type(topic, "Politics");
    await userEvent.click(within(dialog).getByRole("button", { name: "Save changes" }));
    await waitFor(() => expect(actions.updateLibraryQuestion).toHaveBeenCalled());
    expect(actions.updateLibraryQuestion).toHaveBeenCalledWith({
      questionId: "q1",
      question: { type: "typeanswer", text: "Which city is Kenya’s capital?", answer: "Nairobi", alts: [] },
      topic: "Politics",
      resolvesFlag: false,
    });
    await waitFor(() => expect(refresh).toHaveBeenCalled());
    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
  });

  it("explains what's missing instead of saving", async () => {
    render(<LibraryQuestionList items={[item()]} topics={topics} />);
    await chooseAction("What is the capital of Kenya?", "Edit");
    const dialog = await screen.findByRole("dialog");
    await userEvent.clear(within(dialog).getByLabelText("Question"));
    await userEvent.click(within(dialog).getByRole("button", { name: "Save changes" }));
    expect(await within(dialog).findByRole("alert")).toHaveTextContent("Write the question.");
    expect(actions.updateLibraryQuestion).not.toHaveBeenCalled();
  });

  it("shows a server error and stays open", async () => {
    actions.updateLibraryQuestion.mockResolvedValue({ error: "The question couldn’t be saved. Try again." });
    render(<LibraryQuestionList items={[item()]} topics={topics} />);
    await chooseAction("What is the capital of Kenya?", "Edit");
    const dialog = await screen.findByRole("dialog");
    await userEvent.type(within(dialog).getByLabelText("Question"), "!");
    await userEvent.click(within(dialog).getByRole("button", { name: "Save changes" }));
    expect(await within(dialog).findByRole("alert")).toHaveTextContent("couldn’t be saved");
    expect(screen.getByRole("dialog")).toBeInTheDocument();
  });

  it("asks before discarding unsaved changes, and closes freely when nothing changed", async () => {
    render(<LibraryQuestionList items={[item()]} topics={topics} />);
    await chooseAction("What is the capital of Kenya?", "Edit");
    let dialog = await screen.findByRole("dialog", { name: "Edit question" });
    await userEvent.click(within(dialog).getByRole("button", { name: "Cancel" }));
    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());

    await chooseAction("What is the capital of Kenya?", "Edit");
    dialog = await screen.findByRole("dialog", { name: "Edit question" });
    await userEvent.type(within(dialog).getByLabelText("Question"), " Really?");
    await userEvent.click(within(dialog).getByRole("button", { name: "Cancel" }));
    expect(await screen.findByText("Discard unsaved changes?")).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Keep editing" }));
    expect(screen.getByRole("dialog", { name: "Edit question" })).toBeInTheDocument();
    await userEvent.click(within(screen.getByRole("dialog", { name: "Edit question" })).getByRole("button", { name: "Cancel" }));
    await userEvent.click(await screen.findByRole("button", { name: "Discard and leave" }));
    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
    expect(actions.updateLibraryQuestion).not.toHaveBeenCalled();
  });

  it("changes a question's type, carrying the answer over and flagging what's left to fill in", async () => {
    actions.updateLibraryQuestion.mockResolvedValue({});
    render(<LibraryQuestionList items={[item()]} topics={topics} />);
    await chooseAction("What is the capital of Kenya?", "Edit");
    const dialog = await screen.findByRole("dialog", { name: "Edit question" });
    // The library never offers info slides.
    await openTypeMenu(within(dialog));
    expect(screen.queryByRole("option", { name: "Info slide" })).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole("option", { name: "Button" }));

    expect(within(dialog).getByLabelText("Correct answer")).toHaveValue("Nairobi");
    expect(within(dialog).getByRole("status")).toHaveTextContent("Changed from Type answer to Button");
    const wrong = within(dialog).getByLabelText("Wrong answer 1");
    expect(wrong).toHaveAttribute("aria-invalid", "true");
    const note = document.getElementById(wrong.getAttribute("aria-describedby") ?? "");
    expect(note).toHaveTextContent("Check this: Add three wrong answers.");
    await userEvent.click(within(dialog).getByRole("button", { name: "Save changes" }));
    expect(await within(dialog).findByRole("alert")).toHaveTextContent("Add all three wrong answers.");
    expect(actions.updateLibraryQuestion).not.toHaveBeenCalled();

    for (const [index, option] of ["Mombasa", "Kisumu", "Nakuru"].entries()) {
      await userEvent.type(within(dialog).getByLabelText(`Wrong answer ${index + 1}`), option);
    }
    expect(within(dialog).getByLabelText("Wrong answer 1")).not.toHaveAttribute("aria-invalid");
    await userEvent.click(within(dialog).getByRole("button", { name: "Save changes" }));
    await waitFor(() => expect(actions.updateLibraryQuestion).toHaveBeenCalled());
    expect(actions.updateLibraryQuestion.mock.calls[0][0]).toMatchObject({
      question: { type: "button", answer: "Nairobi", options: ["Nairobi", "Mombasa", "Kisumu", "Nakuru"] },
    });
  });

  it("switches back to restore the draft as it was, and treats that as unchanged", async () => {
    render(<LibraryQuestionList items={[item({ question: { type: "typeanswer", text: "Capital?", answer: "Nairobi", alts: ["Nai"] } })]} topics={topics} />);
    await chooseAction("What is the capital of Kenya?", "Edit");
    const dialog = await screen.findByRole("dialog", { name: "Edit question" });
    await chooseType("Button", within(dialog));
    await userEvent.click(within(dialog).getByRole("button", { name: "Switch back to Type answer" }));

    expect(within(dialog).getByLabelText("Correct answer")).toHaveValue("Nairobi");
    expect(within(dialog).getByLabelText("Other accepted answer 1")).toHaveValue("Nai");
    expect(within(dialog).queryByRole("status")).not.toBeInTheDocument();
    await userEvent.click(within(dialog).getByRole("button", { name: "Cancel" }));
    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
  });

  it("asks before discarding a type change", async () => {
    render(<LibraryQuestionList items={[item()]} topics={topics} />);
    await chooseAction("What is the capital of Kenya?", "Edit");
    const dialog = await screen.findByRole("dialog", { name: "Edit question" });
    await chooseType("Checkbox", within(dialog));
    await userEvent.click(within(dialog).getByRole("button", { name: "Cancel" }));
    expect(await screen.findByText("Discard unsaved changes?")).toBeInTheDocument();
  });

  it("clears the flag when a flagged question is fixed by editing", async () => {
    render(<LibraryQuestionList items={[flagged]} topics={topics} />);
    await chooseAction("Who is the current president of Kenya?", "Edit");
    const dialog = await screen.findByRole("dialog");
    expect(dialog).toHaveTextContent("Saving your edit clears this flag");
    const text = within(dialog).getByLabelText("Question");
    await userEvent.clear(text);
    await userEvent.type(text, "Who was president of Kenya in 2023?");
    await userEvent.click(within(dialog).getByRole("button", { name: "Save changes" }));
    await waitFor(() => expect(actions.updateLibraryQuestion).toHaveBeenCalledWith(expect.objectContaining({ questionId: "q2", resolvesFlag: true })));
  });
});

describe("resolving an out-of-date flag", () => {
  it("marks the question as up to date from the menu", async () => {
    render(<LibraryQuestionList items={[flagged]} topics={topics} />);
    await chooseAction("Who is the current president of Kenya?", "Mark as up to date");
    await waitFor(() => expect(actions.keepLibraryQuestion).toHaveBeenCalledWith("q2"));
    await waitFor(() => expect(refresh).toHaveBeenCalled());
  });

  it("offers Mark as up to date only for flagged questions", async () => {
    render(<LibraryQuestionList items={[item()]} topics={topics} />);
    await userEvent.click(screen.getByRole("button", { name: /^Actions for/ }));
    expect(await screen.findByRole("menuitem", { name: "Edit" })).toBeInTheDocument();
    expect(screen.queryByRole("menuitem", { name: "Mark as up to date" })).not.toBeInTheDocument();
  });

  it("opens the editor from the menu to fix it", async () => {
    render(<LibraryQuestionList items={[flagged]} topics={topics} />);
    await chooseAction("Who is the current president of Kenya?", "Edit");
    expect(await screen.findByRole("heading", { name: "Edit question" })).toBeInTheDocument();
  });

  it("shows why it failed and doesn't refresh", async () => {
    actions.keepLibraryQuestion.mockResolvedValue({ error: "The question couldn’t be updated. Try again." });
    render(<LibraryQuestionList items={[flagged]} topics={topics} />);
    await chooseAction("Who is the current president of Kenya?", "Mark as up to date");
    expect(await screen.findByRole("alert")).toHaveTextContent("couldn’t be updated");
    expect(refresh).not.toHaveBeenCalled();
  });
});

describe("selecting several", () => {
  const second = item({ id: "q3", text: "Which river flows through Cairo?" });

  it("shows no bulk actions until something is selected", () => {
    render(<LibraryQuestionList items={[item(), second]} topics={topics} />);
    expect(screen.getByText("Select all on this page")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Archive" })).not.toBeInTheDocument();
  });

  it("counts the selection, selects all on the page and clears", async () => {
    render(<LibraryQuestionList items={[item(), second]} topics={topics} />);
    await userEvent.click(screen.getByRole("checkbox", { name: "Select “What is the capital of Kenya?”" }));
    expect(screen.getByText("1 selected")).toBeInTheDocument();
    await userEvent.click(screen.getByRole("checkbox", { name: "Select all on this page" }));
    expect(screen.getByText("2 selected")).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Clear" }));
    expect(screen.getByText("Select all on this page")).toBeInTheDocument();
    expect(screen.getByRole("checkbox", { name: "Select “What is the capital of Kenya?”" })).not.toBeChecked();
  });

  it("archives everything selected after one confirmation", async () => {
    render(<LibraryQuestionList items={[item(), second]} topics={topics} />);
    await userEvent.click(screen.getByRole("checkbox", { name: "Select all on this page" }));
    await userEvent.click(screen.getByRole("button", { name: "Archive" }));
    const dialog = await screen.findByRole("alertdialog", { name: "Archive 2 questions?" });
    expect(actions.archiveManyLibraryQuestions).not.toHaveBeenCalled();
    await userEvent.click(within(dialog).getByRole("button", { name: "Archive 2 questions" }));
    await waitFor(() => expect(actions.archiveManyLibraryQuestions).toHaveBeenCalledWith(["q1", "q3"]));
    await waitFor(() => expect(refresh).toHaveBeenCalled());
    expect(screen.getByText("Select all on this page")).toBeInTheDocument();
  });

  it("archives nothing when the confirmation is cancelled, and keeps the selection", async () => {
    render(<LibraryQuestionList items={[item(), second]} topics={topics} />);
    await userEvent.click(screen.getByRole("checkbox", { name: "Select “Which river flows through Cairo?”" }));
    await userEvent.click(screen.getByRole("button", { name: "Archive" }));
    await userEvent.click(within(await screen.findByRole("alertdialog", { name: "Archive 1 question?" })).getByRole("button", { name: "Cancel" }));
    expect(actions.archiveManyLibraryQuestions).not.toHaveBeenCalled();
    expect(screen.getByText("1 selected")).toBeInTheDocument();
  });

  it("keeps the dialog and selection when the bulk archive fails", async () => {
    actions.archiveManyLibraryQuestions.mockResolvedValue({ error: "The questions couldn’t be archived. Try again." });
    render(<LibraryQuestionList items={[item(), second]} topics={topics} />);
    await userEvent.click(screen.getByRole("checkbox", { name: "Select all on this page" }));
    await userEvent.click(screen.getByRole("button", { name: "Archive" }));
    await userEvent.click(within(await screen.findByRole("alertdialog")).getByRole("button", { name: "Archive 2 questions" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("couldn’t be archived");
    expect(refresh).not.toHaveBeenCalled();
    expect(screen.getByText("2 selected")).toBeInTheDocument();
  });

  it("offers Restore, without a confirmation, in the archived view", async () => {
    const archived = (over: Partial<LibraryItem>) => item({ archivedAt: "2025-06-01T00:00:00Z", ...over });
    render(<LibraryQuestionList items={[archived({}), archived({ id: "q3", text: "Which river flows through Cairo?" })]} topics={topics} filters={{ archived: true }} />);
    await userEvent.click(screen.getByRole("checkbox", { name: "Select all on this page" }));
    expect(screen.queryByRole("button", { name: "Archive" })).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Restore" }));
    await waitFor(() => expect(actions.restoreManyLibraryQuestions).toHaveBeenCalledWith(["q1", "q3"]));
    await waitFor(() => expect(refresh).toHaveBeenCalled());
  });
});

describe("selecting across pages", () => {
  const second = item({ id: "q3", text: "Which river flows through Cairo?" });

  it("offers every match once the page is selected, and acts on all of them", async () => {
    actions.selectAllLibraryQuestions.mockResolvedValue({ ids: ["q1", "q3", "q9"] });
    actions.archiveManyLibraryQuestions.mockResolvedValue({});
    render(<LibraryQuestionList items={[item(), second]} topics={topics} total={3} filters={{ topic: "Geography" }} />);
    expect(screen.queryByRole("button", { name: "Select all 3 questions" })).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole("checkbox", { name: "Select all on this page" }));
    await userEvent.click(screen.getByRole("button", { name: "Select all 3 questions" }));
    expect(actions.selectAllLibraryQuestions).toHaveBeenCalledWith({ topic: "Geography" });
    expect(await screen.findByText("All 3 questions selected")).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Archive" }));
    await userEvent.click(within(await screen.findByRole("alertdialog", { name: "Archive 3 questions?" })).getByRole("button", { name: "Archive 3 questions" }));
    await waitFor(() => expect(actions.archiveManyLibraryQuestions).toHaveBeenCalledWith(["q1", "q3", "q9"]));
  });

  it("drops back to this page's selection when one is unticked", async () => {
    actions.selectAllLibraryQuestions.mockResolvedValue({ ids: ["q1", "q3", "q9"] });
    render(<LibraryQuestionList items={[item(), second]} topics={topics} total={3} />);
    await userEvent.click(screen.getByRole("checkbox", { name: "Select all on this page" }));
    await userEvent.click(screen.getByRole("button", { name: "Select all 3 questions" }));
    await screen.findByText("All 3 questions selected");
    await userEvent.click(screen.getByRole("checkbox", { name: "Select “Which river flows through Cairo?”" }));
    expect(screen.getByText("1 selected")).toBeInTheDocument();
  });

  it("says so when every match couldn't be selected", async () => {
    actions.selectAllLibraryQuestions.mockResolvedValue({ error: "All the questions couldn’t be selected. Try again." });
    render(<LibraryQuestionList items={[item(), second]} topics={topics} total={30} />);
    await userEvent.click(screen.getByRole("checkbox", { name: "Select all on this page" }));
    await userEvent.click(screen.getByRole("button", { name: "Select all 30 questions" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("couldn’t be selected");
    expect(screen.getByText("2 selected")).toBeInTheDocument();
  });
});

describe("deleting archived questions permanently", () => {
  const archived = (over: Partial<LibraryItem> = {}) => item({ archivedAt: "2025-06-01T00:00:00Z", ...over });

  it("offers Delete permanently in the archived view, and only after a warning", async () => {
    actions.deleteArchivedQuestions.mockResolvedValue({});
    render(<LibraryQuestionList items={[archived(), archived({ id: "q3", text: "Which river flows through Cairo?" })]} topics={topics} filters={{ archived: true }} />);
    await userEvent.click(screen.getByRole("checkbox", { name: "Select all on this page" }));
    await userEvent.click(screen.getByRole("button", { name: "Delete permanently" }));
    const dialog = await screen.findByRole("alertdialog", { name: "Delete 2 questions permanently?" });
    expect(dialog).toHaveTextContent("can’t undo");
    expect(actions.deleteArchivedQuestions).not.toHaveBeenCalled();
    await userEvent.click(within(dialog).getByRole("button", { name: "Delete 2 questions" }));
    await waitFor(() => expect(actions.deleteArchivedQuestions).toHaveBeenCalledWith(["q1", "q3"]));
    await waitFor(() => expect(refresh).toHaveBeenCalled());
  });

  it("isn't offered for questions that aren't archived", async () => {
    render(<LibraryQuestionList items={[item()]} topics={topics} />);
    await userEvent.click(screen.getByRole("checkbox", { name: "Select all on this page" }));
    expect(screen.queryByRole("button", { name: "Delete permanently" })).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: /^Actions for/ }));
    expect(screen.queryByRole("menuitem", { name: /Delete/ })).not.toBeInTheDocument();
  });

  it("deletes one archived question from its menu", async () => {
    actions.deleteArchivedQuestions.mockResolvedValue({});
    render(<LibraryQuestionList items={[archived()]} topics={topics} filters={{ archived: true }} />);
    await chooseAction("What is the capital of Kenya?", "Delete permanently");
    const dialog = await screen.findByRole("alertdialog", { name: "Delete this question permanently?" });
    expect(dialog).toHaveTextContent("Quiz at The Arc");
    await userEvent.click(within(dialog).getByRole("button", { name: "Delete permanently" }));
    await waitFor(() => expect(actions.deleteArchivedQuestions).toHaveBeenCalledWith(["q1"]));
  });
});

describe("archiving", () => {
  it("offers Archive, not Delete, for a question from a played or imported quiz", async () => {
    render(<LibraryQuestionList items={[item()]} topics={topics} />);
    await userEvent.click(screen.getByRole("button", { name: /^Actions for/ }));
    expect(await screen.findByRole("menuitem", { name: "Archive" })).toBeInTheDocument();
    expect(screen.queryByRole("menuitem", { name: "Delete" })).not.toBeInTheDocument();
  });

  it("explains what archiving does and archives only when confirmed", async () => {
    render(<LibraryQuestionList items={[item()]} topics={topics} />);
    await chooseAction("What is the capital of Kenya?", "Archive");
    const dialog = await screen.findByRole("alertdialog", { name: "Archive this question?" });
    expect(dialog).toHaveTextContent("won’t be offered");
    expect(dialog).toHaveTextContent("Quiz at The Arc");
    expect(dialog).toHaveTextContent("restore");
    await userEvent.click(within(dialog).getByRole("button", { name: "Cancel" }));
    await waitFor(() => expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument());
    expect(actions.archiveLibraryQuestion).not.toHaveBeenCalled();

    await chooseAction("What is the capital of Kenya?", "Archive");
    await userEvent.click(within(await screen.findByRole("alertdialog")).getByRole("button", { name: "Archive question" }));
    await waitFor(() => expect(actions.archiveLibraryQuestion).toHaveBeenCalledWith("q1"));
    await waitFor(() => expect(refresh).toHaveBeenCalled());
  });

  it("keeps the dialog open with the error when archiving fails", async () => {
    actions.archiveLibraryQuestion.mockResolvedValue({ error: "The question couldn’t be archived. Try again." });
    render(<LibraryQuestionList items={[item()]} topics={topics} />);
    await chooseAction("What is the capital of Kenya?", "Archive");
    await userEvent.click(within(await screen.findByRole("alertdialog")).getByRole("button", { name: "Archive question" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("couldn’t be archived");
    expect(refresh).not.toHaveBeenCalled();
  });

  it("marks an archived question with text and offers Restore instead of Archive", async () => {
    render(<LibraryQuestionList items={[item({ archivedAt: "2025-06-01T00:00:00Z" })]} topics={topics} />);
    expect(screen.getByText("Archived")).toBeInTheDocument();
    await chooseAction("What is the capital of Kenya?", "Restore");
    await waitFor(() => expect(actions.restoreLibraryQuestion).toHaveBeenCalledWith("q1"));
    await waitFor(() => expect(refresh).toHaveBeenCalled());
  });

  it("shows the error when restoring fails", async () => {
    actions.restoreLibraryQuestion.mockResolvedValue({ error: "The question couldn’t be restored. Try again." });
    render(<LibraryQuestionList items={[item({ archivedAt: "2025-06-01T00:00:00Z" })]} topics={topics} />);
    await chooseAction("What is the capital of Kenya?", "Restore");
    expect(await screen.findByRole("alert")).toHaveTextContent("couldn’t be restored");
    expect(refresh).not.toHaveBeenCalled();
  });
});

describe("deleting", () => {
  it("asks first, naming the question, and deletes only when confirmed", async () => {
    render(<LibraryQuestionList items={[item({ canDelete: true })]} topics={topics} />);
    await chooseAction("What is the capital of Kenya?", "Delete");
    const dialog = await screen.findByRole("alertdialog", { name: "Delete this question?" });
    expect(actions.deleteLibraryQuestion).not.toHaveBeenCalled();
    await userEvent.click(within(dialog).getByRole("button", { name: "Cancel" }));
    await waitFor(() => expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument());
    expect(actions.deleteLibraryQuestion).not.toHaveBeenCalled();

    await chooseAction("What is the capital of Kenya?", "Delete");
    await userEvent.click(within(await screen.findByRole("alertdialog")).getByRole("button", { name: "Delete question" }));
    await waitFor(() => expect(actions.deleteLibraryQuestion).toHaveBeenCalledWith("q1"));
    await waitFor(() => expect(refresh).toHaveBeenCalled());
  });

  it("keeps the dialog open with the error when deleting fails", async () => {
    actions.deleteLibraryQuestion.mockResolvedValue({ error: "The question couldn’t be deleted. Try again." });
    render(<LibraryQuestionList items={[item({ canDelete: true })]} topics={topics} />);
    await chooseAction("What is the capital of Kenya?", "Delete");
    await userEvent.click(within(await screen.findByRole("alertdialog")).getByRole("button", { name: "Delete question" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("couldn’t be deleted");
    expect(refresh).not.toHaveBeenCalled();
  });
});
