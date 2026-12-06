import { act, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { StrictMode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { QuestionSpec } from "@/lib/ai/questionSpec";
import type { ImportInput, MissingAnswer } from "./importTypes";
import { ImportDialog } from "./ImportDialog";

const importQuiz = vi.fn<(input: ImportInput) => Promise<{ error?: string }>>();
const listLibraryQuestionTexts = vi.fn<() => Promise<string[]>>();
const parseFile = vi.fn<(file: File) => Promise<{ name: string; rows: string[][] }[]>>();

const suggestMissingAnswers = vi.fn<(questions: MissingAnswer[]) => Promise<{ error?: string; answers?: (QuestionSpec | null)[] }>>();
type FreshnessInput = { text: string; answer: string; year: string | null }[];
const checkImportFreshness = vi.fn<(questions: FreshnessInput) => Promise<{ error?: string; reasons?: (string | null)[] }>>();
vi.stubGlobal("fetch", async (url: string, init: RequestInit) => {
  if (url !== "/api/import/freshness") throw new Error(`Unexpected fetch: ${url}`);
  const result = await checkImportFreshness(JSON.parse(String(init.body)) as FreshnessInput);
  return new Response(JSON.stringify(result));
});
type CurrentInput = { text: string; answer: string; options: string[]; playedOn: string };
const suggestCurrentAnswer = vi.fn<(question: CurrentInput) => Promise<{ error: string } | { answer: string | null; source?: { title: string; url: string } }>>();
vi.mock("./importQuiz", () => ({
  importQuiz: (input: ImportInput) => importQuiz(input),
  listLibraryQuestionTexts: () => listLibraryQuestionTexts(),
}));
vi.mock("./suggestions", () => ({
  suggestCurrentAnswer: (question: CurrentInput) => suggestCurrentAnswer(question),
  suggestMissingAnswers: (questions: MissingAnswer[]) => suggestMissingAnswers(questions),
}));
type AiReviewInput = { questions: { type: string; text: string; answer: string; options: string[] }[]; playedOn: string };
type AiReviewOutput = { error: string } | { results: ({ findings: { kind: "answer" | "spelling" | "ambiguous" | "dated"; note: string; fix?: { text?: string; answer?: string } }[] } | null)[] };
const reviewImportWithAi = vi.fn<(input: AiReviewInput) => Promise<AiReviewOutput>>();
vi.mock("./aiReviewAction", () => ({ reviewImportWithAi: (input: AiReviewInput) => reviewImportWithAi(input) }));
vi.mock("./parseFile", () => ({ parseFile: (file: File) => parseFile(file) }));

const sheet = {
  name: "Sheet1",
  rows: [
    ["Question", "Answer", "Options", "Date used"],
    ["Capital of Kenya?", "Nairobi", "Mombasa|Nairobi|Kisumu|Nakuru", "2020-04-18"],
    ["Who is the current Kenyan president?", "William Ruto", "", "2020-04-18"],
    ["Name a Kenyan lake", "", "", "2020-04-18"],
    ["Who sang Unbwogable?", "Gidi Gidi Maji Maji", "", "2020-04-18"],
  ],
};

async function uploadFile(name = "quiz.csv") {
  render(<ImportDialog />);
  await userEvent.click(screen.getByRole("button", { name: "Import past quizzes" }));
  const dialog = await screen.findByRole("dialog");
  const input = dialog.querySelector<HTMLInputElement>("input[type=file]")!;
  await userEvent.upload(input, new File(["x"], name, { type: "text/csv" }), { applyAccept: false });
  return dialog;
}

/** From quiz details to the questions to review, once the AI check has finished. */
async function toReview() {
  const next = await screen.findByRole("button", { name: "Continue" });
  await userEvent.click(next);
}

/** From the review to the import summary. */
async function toImport() {
  await userEvent.click(screen.getByRole("button", { name: "Continue" }));
}

/** The progress line, e.g. "2 of 3 reviewed, 1 needs a look". */
function progressLine() {
  return screen.getByText((_, element) => element?.tagName === "P" && /of \d+ reviewed/.test(element.textContent ?? "")).textContent;
}

/** "Review all with AI": the out-of-date check, then AI's review. Waits until the questions are back. */
async function reviewAllWithAi() {
  await userEvent.click(await screen.findByRole("button", { name: "Review all with AI" }));
}

async function uploadAndReview(name?: string) {
  const dialog = await uploadFile(name);
  await toReview();
  return dialog;
}

describe("ImportDialog", () => {
  beforeEach(() => {
    importQuiz.mockReset().mockResolvedValue({});
    listLibraryQuestionTexts.mockReset().mockResolvedValue(["Who sang “Unbwogable”?"]);
    parseFile.mockReset().mockResolvedValue([sheet]);
    checkImportFreshness.mockReset().mockImplementation(async (questions) => ({ reasons: questions.map(() => null) }));
    reviewImportWithAi.mockReset().mockResolvedValue({ error: "AI is off in this test." } as never);
    suggestMissingAnswers.mockReset().mockResolvedValue({ answers: [] });
    suggestCurrentAnswer.mockReset().mockResolvedValue({ answer: null });
  });

  it("rejects files that aren't spreadsheets without reading them", async () => {
    await uploadFile("notes.pdf");
    expect(await screen.findByRole("alert")).toHaveTextContent("“notes.pdf” isn’t a .csv, .xlsx or .xls file.");
    expect(parseFile).not.toHaveBeenCalled();
  });

  it("shows a read error in the drop zone", async () => {
    parseFile.mockRejectedValue(new Error("That file looks empty."));
    await uploadFile();
    expect(await screen.findByRole("alert")).toHaveTextContent("That file looks empty.");
  });

  it("starts on the quiz details, titling the quiz from its date", async () => {
    await uploadFile();
    expect(await screen.findByRole("heading", { name: "Quiz details" })).toBeInTheDocument();
    expect(screen.getByText("4 questions played on 18 Apr 2020")).toBeInTheDocument();
    expect(screen.getByLabelText("Quiz title")).toHaveValue("Quiz on 18 Apr 2020");
    // Only the details on this screen: no questions yet.
    expect(screen.queryByRole("article")).not.toBeInTheDocument();
  });

  it("saves only the title and date on Details; the out-of-date check runs under Review all with AI", async () => {
    let finish: (value: { reasons: null[] }) => void = () => {};
    checkImportFreshness.mockImplementation(() => new Promise((resolve) => (finish = resolve)));
    await uploadFile();
    expect(await screen.findByRole("button", { name: "Continue" })).toBeEnabled();
    expect(screen.queryByText("AI is checking for out-of-date answers")).not.toBeInTheDocument();
    expect(checkImportFreshness).not.toHaveBeenCalled();

    await toReview();
    await reviewAllWithAi();
    // Only AI's checklist while it runs, on its first step.
    const checklist = await screen.findByRole("list", { name: "What AI is doing" });
    const steps = within(checklist).getAllByRole("listitem");
    ["Checking for out-of-date answers", "Reviewing questions and fixing answers", "Filling in missing answers", "Updating out-of-date answers to today’s"].forEach((label, index) =>
      expect(steps[index]).toHaveTextContent(label),
    );
    expect(within(checklist).getAllByRole("listitem")[0]).toHaveTextContent("in progress");
    expect(screen.queryByRole("article")).not.toBeInTheDocument();
    await act(async () => finish({ reasons: [null, null] }));
    await waitFor(() => expect(reviewImportWithAi).toHaveBeenCalled());
  });

  it("needs every question decided, then summarises and imports the approved ones", async () => {
    await uploadAndReview();
    expect(screen.getByRole("heading", { name: "Review 3 questions" })).toBeInTheDocument();
    const card = await screen.findByRole("article", { name: "Question 1 of 3" });
    expect(card).toHaveTextContent("Who is the current Kenyan president?");
    // The likely duplicate and the missing answer start out rejected (not counted as approved); the time-sensitive one needs a decision.
    expect(progressLine()).toBe("0 of 1 reviewed, 1 needs a look. 1 already in your library, 1 with no answer, left out automatically.");
    // The question still to check holds up moving on.
    expect(screen.getByRole("button", { name: "1 question to check" })).toBeDisabled();

    await userEvent.click(within(card).getByRole("button", { name: "Keep" }));

    expect(progressLine()).toBe("1 of 1 reviewed. 1 already in your library, 1 with no answer, left out automatically.");
    expect(within(screen.getByRole("article")).getByText("Kept")).toBeInTheDocument();
    await toImport();
    expect(screen.getByRole("heading", { name: "Import 2 questions" })).toBeInTheDocument();
    // One calm sentence, the left-out questions behind a link.
    expect(screen.getByText("They go into “Quiz on 18 Apr 2020”. 2 left out.")).toBeInTheDocument();
    expect(screen.queryByRole("region", { name: "Summary" })).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Show the 2 questions left out" }));
    expect(screen.getByRole("list", { name: "Left out" })).toHaveTextContent("Name a Kenyan lake");
    await userEvent.click(screen.getByRole("button", { name: "Import 2 questions" }));

    await waitFor(() => expect(importQuiz).toHaveBeenCalledTimes(1));
    expect(importQuiz.mock.calls[0][0]).toEqual({
      title: "Quiz on 18 Apr 2020",
      date: "2020-04-18",
      questions: [
        { question: { type: "button", text: "Capital of Kenya?", options: ["Mombasa", "Nairobi", "Kisumu", "Nakuru"], answer: "Nairobi" } },
        { question: { type: "typeanswer", text: "Who is the current Kenyan president?", answer: "William Ruto", alts: [] } },
      ],
    });
    // The import ends on a summary of what came over and what was left out, and why.
    const result = await screen.findByRole("region", { name: "Import result" });
    expect(result).toHaveTextContent("2 questions imported");
    expect(result).toHaveTextContent("Added to “Quiz on 18 Apr 2020”");
    await userEvent.click(screen.getByRole("button", { name: "Show the 2 questions left out" }));
    const leftOut = screen.getByRole("list", { name: "Left out" });
    expect(leftOut).toHaveTextContent("Looks like a question already in your library");
    expect(leftOut).toHaveTextContent("The answer is missing");
    await userEvent.click(screen.getByRole("button", { name: "Done" }));
    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
  });

  it("lets the host add a missing answer and then approve it", async () => {
    await uploadAndReview();
    await userEvent.click(await screen.findByRole("button", { name: "Next question" }));
    const card = screen.getByRole("article", { name: "Question 2 of 3" });
    // No "Answer missing" line: Keep just waits until there's an answer.
    expect(within(card).queryByText(/Answer missing|Needs fixing/)).not.toBeInTheDocument();
    expect(within(card).getByRole("button", { name: "Keep" })).toBeDisabled();
    expect(within(card).queryByText(/^Left out/)).not.toBeInTheDocument();

    await userEvent.type(within(card).getByLabelText("Correct answer"), "Lake Victoria");
    expect(within(card).queryByRole("list", { name: "Needs a look" })).not.toBeInTheDocument();
    await userEvent.click(within(card).getByRole("button", { name: "Keep" }));

    // Kept, and on to the one question still undecided.
    expect(progressLine()).toBe("1 of 2 reviewed, 1 needs a look. 1 already in your library, left out automatically.");
    expect(screen.getByRole("article", { name: "Question 1 of 3" })).toBeInTheDocument();
  });

  it("disables Keep on an incomplete question, saying why on hover, with no Needs fixing line", async () => {
    parseFile.mockResolvedValue([{ name: "Sheet1", rows: [["Question", "Answer", "Type", "Date"], ["How tall?", "tall", "Range", "2020-04-18"]] }]);
    listLibraryQuestionTexts.mockResolvedValue([]);
    await uploadAndReview();
    const card = await screen.findByRole("article", { name: "Question 1 of 1" });

    const keep = within(card).getByRole("button", { name: "Keep" });
    expect(keep).toBeDisabled();
    expect(keep).toHaveAttribute("title", expect.stringContaining("Set the correct number and the accepted range."));
    expect(card).not.toHaveTextContent("Needs fixing");
  });

  it("asks for the date when the file doesn't have one", async () => {
    parseFile.mockResolvedValue([{ name: "Sheet1", rows: [["Question", "Answer"], ["Capital of Kenya?", "Nairobi"]] }]);
    listLibraryQuestionTexts.mockResolvedValue([]);
    await uploadFile();

    expect(await screen.findByText("The file doesn’t say when it was played. Choose the date.")).toBeInTheDocument();
    expect(await screen.findByRole("button", { name: "Continue" })).toBeDisabled();

    await userEvent.click(screen.getByRole("button", { name: /Date played|Choose the date played/ }));
    const calendar = await screen.findByRole("grid");
    await userEvent.click(within(calendar).getAllByRole("button").find((button) => button.textContent === "5" && !button.closest("[data-outside]"))!);
    const today = new Date();
    const expected = `Quiz on ${new Date(today.getFullYear(), today.getMonth(), 5, 12).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })}`;
    expect(screen.getByLabelText("Quiz title")).toHaveValue(expected);
    expect(screen.getByRole("button", { name: "Continue" })).toBeEnabled();
  });

  it("has no left-out list when everything came over, and Escape closes without asking", async () => {
    parseFile.mockResolvedValue([{ name: "Sheet1", rows: [["Question", "Answer", "Date"], ["Capital of Kenya?", "Nairobi", "2020-04-18"]] }]);
    listLibraryQuestionTexts.mockResolvedValue([]);
    await uploadFile();
    await toReview();
    // Nothing needs a look, so the Review step just says so.
    expect(await screen.findByText(/Every question looks ready/)).toBeInTheDocument();
    await toImport();
    await userEvent.click(await screen.findByRole("button", { name: "Import 1 question" }));

    expect(await screen.findByRole("region", { name: "Import result" })).toHaveTextContent("1 question imported");
    expect(screen.queryByRole("button", { name: /left out$/ })).not.toBeInTheDocument();
    await userEvent.keyboard("{Escape}");
    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
    expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument();
  });

  it("shows the server's error and stays open", async () => {
    importQuiz.mockResolvedValue({ error: "The quiz couldn’t be imported. Try again." });
    parseFile.mockResolvedValue([{ name: "Sheet1", rows: [["Question", "Answer", "Date"], ["Capital of Kenya?", "Nairobi", "2020-04-18"]] }]);
    listLibraryQuestionTexts.mockResolvedValue([]);
    await uploadFile();
    await toReview();
    await toImport();
    await userEvent.click(await screen.findByRole("button", { name: "Import 1 question" }));

    expect(await screen.findByRole("alert")).toHaveTextContent("The quiz couldn’t be imported.");
    expect(screen.getByRole("dialog")).toBeInTheDocument();
  });

  describe("Approve all and Review with AI", () => {
    const threeToReview = [
      {
        name: "Sheet1",
        rows: [
          ["Question", "Answer", "Options", "Date"],
          ["Who is the current Kenyan president?", "William Ruto", "", "2020-04-18"],
          ["Who is the current Miss Kenya?", "Someone", "", "2020-04-18"],
          ["Who is the reigning Africa Cup of Nations champion?", "Senegal", "", "2020-04-18"],
        ],
      },
    ];

    beforeEach(() => {
      parseFile.mockResolvedValue(threeToReview);
      listLibraryQuestionTexts.mockResolvedValue([]);
      reviewImportWithAi.mockReset();
    });

    it("offers no bulk approve while every question still needs a look", async () => {
      await uploadAndReview();
      expect(progressLine()).toBe("0 of 3 reviewed, 3 need a look");
      expect(screen.queryByRole("button", { name: /Approve all/ })).not.toBeInTheDocument();
    });

    it("runs as one job behind a checklist, then shows every question filled in, ready to approve and continue", async () => {
      let finish: (value: never) => void = () => {};
      reviewImportWithAi.mockReturnValue(new Promise((resolve) => (finish = resolve)));
      await uploadAndReview();
      await reviewAllWithAi();

      // Nothing to decide while it runs: no card, no Back, just the checklist.
      expect(await screen.findByRole("list", { name: "What AI is doing" })).toBeInTheDocument();
      expect(screen.queryByRole("article")).not.toBeInTheDocument();
      expect(screen.queryByRole("button", { name: "Back" })).not.toBeInTheDocument();

      finish(({ results: [{ findings: [] }, { findings: [] }, { findings: [{ kind: "dated", note: "Ivory Coast won in 2024.", fix: { answer: "Ivory Coast" } }] }] }) as never);
      expect(await screen.findByText(/AI reviewed every question and filled in the answers/)).toBeInTheDocument();
      expect(reviewImportWithAi.mock.calls[0][0]).toMatchObject({ playedOn: "2020-04-18", questions: [{ type: "typeanswer", text: "Who is the current Kenyan president?", answer: "William Ruto", options: [] }, {}, {}] });

      await userEvent.click(screen.getByRole("button", { name: "Next question" }));
      await userEvent.click(screen.getByRole("button", { name: "Next question" }));
      const card = screen.getByRole("article", { name: "Question 3 of 3" });
      expect(within(card).getByLabelText("Correct answer")).toHaveValue("Ivory Coast");
      expect(card).not.toHaveTextContent("Ivory Coast won in 2024.");
      expect(within(card).queryByRole("button", { name: "Review with AI" })).not.toBeInTheDocument();

      // Approving is moving on.
      await userEvent.click(screen.getByRole("button", { name: "Approve 3 and continue" }));
      expect(await screen.findByRole("button", { name: "Import 3 questions" })).toBeEnabled();
    });

    it("fills missing answers and updates out-of-date ones to today's in the same job", async () => {
      parseFile.mockResolvedValue([
        {
          name: "Sheet1",
          rows: [
            ["Question", "Answer", "Options", "Date"],
            ["Hottest place on earth?", "", "Lut Desert|Death Valley|Sahara|Danakil", "2020-04-18"],
            ["Who is the reigning Miss Universe?", "Zozibini Tunzi", "Zozibini Tunzi|Catriona Gray|Iris Mittenaere|Pia Wurtzbach", "2020-04-18"],
          ],
        },
      ]);
      checkImportFreshness.mockImplementation(async (questions) => ({ reasons: questions.map((question) => (question.text.includes("Miss Universe") ? "It changes every year." : null)) }));
      suggestMissingAnswers.mockResolvedValue({ answers: [{ type: "button", question: "Hottest place on earth?", options: [], answer: "Death Valley", answers: [], items: [], value: null, min: null, max: null, unit: "", alternatives: [] } as QuestionSpec] });
      suggestCurrentAnswer.mockResolvedValue({ answer: "Victoria Kjær Theilvig" });
      await uploadAndReview();
      await reviewAllWithAi();

      expect(await screen.findByText(/AI reviewed every question/)).toBeInTheDocument();
      expect(suggestMissingAnswers).toHaveBeenCalledTimes(1);
      expect(suggestCurrentAnswer).toHaveBeenCalledTimes(1);
      // Nothing left open on either question.
      expect(screen.getByRole("article")).not.toHaveTextContent("Fix it before approving");
      await userEvent.click(screen.getByRole("button", { name: "Approve 2 and continue" }));
      await userEvent.click(await screen.findByRole("button", { name: "Import 2 questions" }));
      await waitFor(() => expect(importQuiz).toHaveBeenCalled());
      const imported = importQuiz.mock.calls[0][0].questions.map((entry) => ("answer" in entry.question ? entry.question.answer : undefined));
      expect(imported).toEqual(["Death Valley", "Victoria Kjær Theilvig"]);
    });

    it("says what AI couldn't finish and retries only that", async () => {
      reviewImportWithAi.mockResolvedValueOnce({ results: [{ findings: [] }, null, { findings: [] }] } as never).mockResolvedValueOnce({ results: [{ findings: [] }] } as never);
      await uploadAndReview();
      await reviewAllWithAi();

      expect(await screen.findByText(/AI couldn’t finish 1 question\./)).toBeInTheDocument();
      await userEvent.click(screen.getByRole("button", { name: "Try again" }));
      await waitFor(() => expect(reviewImportWithAi).toHaveBeenCalledTimes(2));
      expect(reviewImportWithAi.mock.calls[1][0].questions).toEqual([expect.objectContaining({ text: "Who is the current Miss Kenya?" })]);
      await waitFor(() => expect(screen.queryByText(/AI couldn’t finish/)).not.toBeInTheDocument());
    });

    it("explains a failed AI review calmly and leaves the questions to the host", async () => {
      reviewImportWithAi.mockResolvedValue({ error: "AI is busy right now. Wait a minute and try again." } as never);
      await uploadAndReview();
      await reviewAllWithAi();

      const warning = await screen.findByText(/AI couldn’t finish 3 questions\. AI is busy right now/);
      expect(warning.closest("[data-slot=notice]")).toHaveAttribute("data-tone", "warning");
      expect(progressLine()).toBe("0 of 3 reviewed, 3 need a look");
    });
  });

  it("decides with keyboard shortcuts and moves on to the next undecided question", async () => {
    parseFile.mockResolvedValue([
      {
        name: "Sheet1",
        rows: [
          ["Question", "Answer", "Date"],
          ["Who is the current Kenyan president?", "William Ruto", "2020-04-18"],
          ["Who is the current Miss Kenya?", "Someone", "2020-04-18"],
        ],
      },
    ]);
    listLibraryQuestionTexts.mockResolvedValue([]);
    await uploadAndReview();
    expect(screen.getByRole("article", { name: "Question 1 of 2" })).toBeInTheDocument();

    await userEvent.keyboard("k");
    expect(screen.getByRole("article", { name: "Question 2 of 2" })).toBeInTheDocument();
    await userEvent.keyboard("l");
    expect(progressLine()).toBe("2 of 2 reviewed");
    expect(screen.getByRole("button", { name: "Continue" })).toBeEnabled();
  });

  describe("changes that start the review over", () => {
    /** Approves a question in the review, then goes back to the details, where columns and sheets are chosen. */
    async function approveFirst() {
      await toReview();
      const card = await screen.findByRole("article", { name: "Question 1 of 3" });
      await userEvent.click(within(card).getByRole("button", { name: "Keep" }));
      expect(progressLine()).toBe("1 of 1 reviewed. 1 already in your library, 1 with no answer, left out automatically.");
      await userEvent.click(screen.getByRole("button", { name: "Back" }));
    }

    async function chooseAnswerColumn(option: string) {
      await userEvent.click(screen.getByRole("button", { name: "Match your columns" }));
      await userEvent.click(screen.getByRole("combobox", { name: /^Answer/ }));
      await userEvent.click(await screen.findByRole("option", { name: option }));
    }

    it("asks before a column change drops the host's decisions, and keeps them on cancel", async () => {
      await uploadFile();
      await approveFirst();
      await chooseAnswerColumn("Options");

      const confirm = await screen.findByRole("alertdialog", { name: "Change the Answer column?" });
      expect(confirm).toHaveTextContent("your review of 1 question");
      await userEvent.click(within(confirm).getByRole("button", { name: "Keep my review" }));

      await waitFor(() => expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument());
      await toReview();
      expect(progressLine()).toBe("1 of 1 reviewed. 1 already in your library, 1 with no answer, left out automatically.");
    });

    it("re-reads the file once the host confirms the column change", async () => {
      await uploadFile();
      await approveFirst();
      await chooseAnswerColumn("Options");
      await userEvent.click(within(await screen.findByRole("alertdialog")).getByRole("button", { name: "Change and start over" }));

      await waitFor(() => expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument());
      await toReview();
      expect(screen.queryByText("Kept")).not.toBeInTheDocument();
    });

    it("changes the column straight away when nothing has been decided yet", async () => {
      parseFile.mockResolvedValue([{ name: "Sheet1", rows: [["Question", "Answer", "Notes"], ["Capital of Kenya?", "Nairobi", "x"]] }]);
      listLibraryQuestionTexts.mockResolvedValue([]);
      await uploadFile();
      await screen.findByRole("heading", { name: "Quiz details" });
      await chooseAnswerColumn("Notes");
      expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument();
    });

    it("asks before switching sheet when there are decisions to lose", async () => {
      parseFile.mockResolvedValue([sheet, { ...sheet, name: "Sheet2" }]);
      await uploadFile();
      await approveFirst();
      await userEvent.click(screen.getByRole("combobox", { name: "Sheet" }));
      await userEvent.click(await screen.findByRole("option", { name: "Sheet2" }));

      const confirm = await screen.findByRole("alertdialog", { name: "Switch to the “Sheet2” sheet?" });
      await userEvent.click(within(confirm).getByRole("button", { name: "Keep my review" }));
      await waitFor(() => expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument());
      await toReview();
      expect(progressLine()).toBe("1 of 1 reviewed. 1 already in your library, 1 with no answer, left out automatically.");
    });
  });

  describe("unsaved review work", () => {
    it("closes straight away when nothing was reviewed yet", async () => {
      await uploadFile();
      await screen.findByRole("heading", { name: "Quiz details" });
      await userEvent.keyboard("{Escape}");
      await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
    });

    it("asks before closing or choosing another file once questions are decided", async () => {
      await uploadAndReview();
      const card = await screen.findByRole("article");
      await userEvent.click(within(card).getByRole("button", { name: "Keep" }));
      await userEvent.click(screen.getByRole("button", { name: "Back" }));

      await userEvent.click(screen.getByRole("button", { name: "Choose another file" }));
      await userEvent.click(await screen.findByRole("button", { name: "Keep editing" }));
      expect(screen.getByRole("heading", { name: "Quiz details" })).toBeInTheDocument();

      await userEvent.keyboard("{Escape}");
      expect(await screen.findByRole("alertdialog", { name: "Discard unsaved changes?" })).toBeInTheDocument();
      await userEvent.click(screen.getByRole("button", { name: "Discard and leave" }));
      await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
    });

    it("doesn't ask after the import succeeds", async () => {
      await uploadAndReview();
      const card = await screen.findByRole("article");
      await userEvent.click(within(card).getByRole("button", { name: "Keep" }));
      await toImport();
      await userEvent.click(screen.getByRole("button", { name: "Import 2 questions" }));
      await userEvent.click(await screen.findByRole("button", { name: "Done" }));
      await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
      expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument();
    });
  });

  describe("out-of-date check", () => {
    it("moves a question AI flags as out of date into review, with its reason", async () => {
      const capital = { ...sheet, rows: [sheet.rows[0], sheet.rows[1], ["Who holds the marathon world record?", "Kelvin Kiptum", "", "2020-04-18"]] };
      parseFile.mockResolvedValue([capital]);
      checkImportFreshness.mockImplementation(async (questions) => ({
        reasons: questions.map((question) => (question.text.includes("marathon") ? "Records get broken, so this may have changed." : null)),
      }));
      await uploadAndReview();
      await reviewAllWithAi();

      const card = await screen.findByRole("article", { name: "Question 1 of 1" });
      expect(card).toHaveTextContent("Who holds the marathon world record?");
      expect(card).toHaveTextContent("May be out of date: Records get broken, so this may have changed.");
      expect(checkImportFreshness).toHaveBeenCalledWith(expect.arrayContaining([{ text: "Capital of Kenya?", answer: expect.any(String), year: "2020" }]));
    });

    it("sends and counts each question once, even when React runs effects twice", async () => {
      let finish: (value: { reasons: null[] }) => void = () => {};
      checkImportFreshness.mockImplementation(() => new Promise((resolve) => (finish = resolve)));
      render(<StrictMode><ImportDialog /></StrictMode>);
      await userEvent.click(screen.getByRole("button", { name: "Import past quizzes" }));
      const dialog = await screen.findByRole("dialog");
      await userEvent.upload(dialog.querySelector<HTMLInputElement>("input[type=file]")!, new File(["x"], "quiz.csv", { type: "text/csv" }), { applyAccept: false });
      await toReview();
      await reviewAllWithAi();

      const checklist = await screen.findByRole("list", { name: "What AI is doing" }, { timeout: 3000 });
      expect(within(checklist).getAllByRole("listitem")[0]).toHaveTextContent("0 of 2");
      expect(checkImportFreshness).toHaveBeenCalledTimes(1);
      await act(async () => finish({ reasons: [null, null] }));
    });

    it("retries a failed check, then still lets the host import if it keeps failing", async () => {
      vi.useFakeTimers({ shouldAdvanceTime: true });
      try {
        checkImportFreshness.mockResolvedValue({ error: "AI is busy." });
        await uploadFile();
        await toReview();
        await reviewAllWithAi();
        await act(() => vi.advanceTimersByTimeAsync(15000));
        expect(await screen.findByText(/AI couldn’t finish/)).toBeInTheDocument();
        expect(checkImportFreshness).toHaveBeenCalledTimes(3);
      } finally {
        vi.useRealTimers();
      }
    });

    it("recovers when a retry succeeds", async () => {
      vi.useFakeTimers({ shouldAdvanceTime: true });
      try {
        checkImportFreshness.mockResolvedValueOnce({ error: "Wait a minute." });
        await uploadFile();
        await toReview();
        await reviewAllWithAi();
        await act(() => vi.advanceTimersByTimeAsync(4000));
        await waitFor(() => expect(checkImportFreshness).toHaveBeenCalledTimes(2));
        expect(screen.queryByText(/for out-of-date answers\./)).not.toBeInTheDocument();
      } finally {
        vi.useRealTimers();
      }
    });
  });

  describe("one-click AI fix on a question", () => {
    const answerless = { type: "button", question: "Hottest place on earth?", options: [], answer: "Death Valley", answers: [], items: [], value: null, min: null, max: null, unit: "", alternatives: [] };

    it("fills a missing answer and approves the question in one click", async () => {
      parseFile.mockResolvedValue([{ name: "Sheet1", rows: [["Question", "Answer", "Options", "Date"], ["Hottest place on earth?", "", "Lut Desert|Death Valley|Sahara|Danakil", "2020-04-18"]] }]);
      listLibraryQuestionTexts.mockResolvedValue([]);
      suggestMissingAnswers.mockResolvedValue({ answers: [answerless as QuestionSpec] });
      await uploadAndReview();

      const card = await screen.findByRole("article", { name: "Question 1 of 1" });
      // Typing an answer that isn't an option is only for out-of-date questions.
      expect(within(card).queryByRole("button", { name: "Answer not in the list?" })).not.toBeInTheDocument();
      await userEvent.click(within(card).getByRole("button", { name: "Review with AI" }));

      expect(await within(card).findByText(/Answer filled in by AI/)).toBeInTheDocument();
      // Filled, not approved: the host keeps it.
      expect(within(card).getByRole("button", { name: "Keep" })).toHaveAttribute("aria-pressed", "false");
      expect(within(card).getByRole("button", { name: "Keep" })).toBeEnabled();
      expect(within(card).queryByRole("button", { name: "Review with AI" })).not.toBeInTheDocument();
    });

    const missUniverse = [
      { name: "Sheet1", rows: [["Question", "Answer", "Options", "Date"], ["Who is the reigning Miss Universe?", "Zozibini Tunzi", "Zozibini Tunzi|Catriona Gray|Iris Mittenaere|Pia Wurtzbach", "2020-04-18"]] },
    ];

    async function openOutOfDate() {
      parseFile.mockResolvedValue(missUniverse);
      listLibraryQuestionTexts.mockResolvedValue([]);
      checkImportFreshness.mockImplementation(async (questions) => ({ reasons: questions.map(() => "Miss Universe changes every year.") }));
      await uploadAndReview();
      await reviewAllWithAi();
      return screen.findByRole("article", { name: "Question 1 of 1" });
    }

    it("updates an out-of-date answer to today's and swaps it into the options, leaving the decision to the host", async () => {
      // The job couldn't confirm today's answer, so the question offers its own Review with AI.
      const card = await openOutOfDate();
      suggestCurrentAnswer.mockResolvedValue({ answer: "Victoria Kjær Theilvig", source: { title: "Miss Universe 2024", url: "https://example.org/miss-universe" } });
      await userEvent.click(await within(card).findByRole("button", { name: "Review with AI" }));

      expect(await within(card).findByText(/Answer updated by AI to today’s/)).toBeInTheDocument();
      expect(within(card).getByRole("button", { name: "Keep" })).toHaveAttribute("aria-pressed", "false");
      expect(within(card).getByRole("link", { name: "Miss Universe 2024" })).toHaveAttribute("href", "https://example.org/miss-universe");
      expect(within(card).getByRole("combobox")).toHaveTextContent("Victoria Kjær Theilvig");
      expect(suggestCurrentAnswer).toHaveBeenCalledWith(expect.objectContaining({ text: "Who is the reigning Miss Universe?", answer: "Zozibini Tunzi", playedOn: "2020-04-18" }));
      await userEvent.click(within(card).getByRole("button", { name: "Keep" }));
      await toImport();
      await userEvent.click(screen.getByRole("button", { name: "Import 1 question" }));
      // The old winner stays as a distractor; the last wrong option made way.
      await waitFor(() =>
        expect(importQuiz.mock.calls[0][0].questions[0].question).toMatchObject({
          answer: "Victoria Kjær Theilvig",
          options: ["Zozibini Tunzi", "Catriona Gray", "Iris Mittenaere", "Victoria Kjær Theilvig"],
        }),
      );
    });

    it("leaves the question undecided when AI can't confirm today's answer online", async () => {
      suggestCurrentAnswer.mockResolvedValue({ answer: null });
      const card = await openOutOfDate();
      await userEvent.click(await within(card).findByRole("button", { name: "Review with AI" }));

      // A warning, not an error: nothing broke, it's the host's call.
      const notice = await screen.findByText(/AI couldn’t confirm today’s answer online/);
      expect(notice.closest("[data-slot=notice]")).toHaveAttribute("data-tone", "warning");
      expect(within(card).getByRole("button", { name: "Keep" })).toHaveAttribute("aria-pressed", "false");
    });

    it("lets the host type an answer that isn't among the options", async () => {
      const card = await openOutOfDate();
      await userEvent.click(within(card).getByRole("button", { name: "Answer not in the list?" }));
      await userEvent.type(within(card).getByLabelText("Type the correct answer"), "Victoria Kjær Theilvig");
      expect(card).toHaveTextContent("It replaces “Pia Wurtzbach” in the options.");
      await userEvent.click(within(card).getByRole("button", { name: "Use this answer" }));

      expect(within(card).getByRole("combobox")).toHaveTextContent("Victoria Kjær Theilvig");
      await userEvent.click(within(card).getByRole("button", { name: "Keep" }));
      await toImport();
      await userEvent.click(screen.getByRole("button", { name: "Import 1 question" }));
      await waitFor(() => expect(importQuiz.mock.calls[0][0].questions[0].question).toMatchObject({ answer: "Victoria Kjær Theilvig" }));
    });
  });
});
