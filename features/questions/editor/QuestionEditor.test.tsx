import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { EditorHelpInput } from "@/features/ai/actions";
import type { SaveQuestionInput } from "@/features/questions/editor/saveQuestion";
import type { QuestionSpec } from "@/lib/ai/questionSpec";
import { type EditorTarget, QuestionEditor } from "./QuestionEditor";

const saveQuestion = vi.fn<(input: SaveQuestionInput) => Promise<{ error?: string; venueRepeat?: { text: string; usedOn: string } }>>();
vi.mock("@/features/questions/editor/saveQuestion", () => ({ saveQuestion: (input: SaveQuestionInput) => saveQuestion(input) }));

const suggestForEditor = vi.fn<(input: EditorHelpInput) => Promise<{ error?: string; spec?: QuestionSpec }>>();
const lookUpYouTubeVideo = vi.fn<(videoId: string) => Promise<{ title: string; song: string; artist: string } | null>>();
vi.mock("../fields/musicActions", () => ({ lookUpYouTubeVideo: (videoId: string) => lookUpYouTubeVideo(videoId) }));
vi.mock("@/features/ai/actions", () => ({ suggestForEditor: (input: EditorHelpInput) => suggestForEditor(input) }));

const spec = (fields: Partial<QuestionSpec>): QuestionSpec => ({
  type: "button",
  question: "",
  options: [],
  answer: "",
  answers: [],
  items: [],
  value: null,
  min: null,
  max: null,
  unit: "",
  alternatives: [],
  ...fields,
});

const NIGHT = "11111111-1111-4111-8111-111111111111";
const ROUND = "22222222-2222-4222-8222-222222222222";
const target: EditorTarget = { nightId: NIGHT, orgId: "00000000-0000-4000-8000-000000000001", roundId: ROUND, roundNumber: 2, topic: "Geography", plannedCount: 3, questionCount: 1 };

/** Picks a question type from the editor's type dropdown. */
async function chooseType(name: string, scope: { getByRole: typeof screen.getByRole } = screen) {
  await userEvent.click(scope.getByRole("combobox", { name: "Question type" }));
  await userEvent.click(await screen.findByRole("option", { name }));
}

describe("QuestionEditor", () => {
  beforeEach(() => {
    saveQuestion.mockReset().mockResolvedValue({});
    suggestForEditor.mockReset();
  });

  it("shows the round and the question's place in it", async () => {
    render(<QuestionEditor target={target} onClose={() => {}} />);
    expect(await screen.findByRole("dialog", { name: "Round 2: Geography" })).toHaveTextContent("Question 2 of 3");
    expect(screen.getByRole("button", { name: "Save and next question" })).toBeInTheDocument();
  });

  it("explains what's missing instead of saving", async () => {
    render(<QuestionEditor target={target} onClose={() => {}} />);
    await userEvent.type(await screen.findByLabelText("Question"), "Capital of Kenya?");
    await userEvent.type(screen.getByLabelText("Correct answer"), "Nairobi");

    await userEvent.click(screen.getByRole("button", { name: "Save and next question" }));

    expect(screen.getByRole("alert")).toHaveTextContent("Add all three wrong answers.");
    expect(saveQuestion).not.toHaveBeenCalled();
  });

  it("saves a Button question and moves on to the next one", async () => {
    render(<QuestionEditor target={target} onClose={() => {}} />);
    await userEvent.type(await screen.findByLabelText("Question"), "Capital of Kenya?");
    await userEvent.type(screen.getByLabelText("Correct answer"), "Nairobi");
    await userEvent.type(screen.getByLabelText("Wrong answer 1"), "Mombasa");
    await userEvent.type(screen.getByLabelText("Wrong answer 2"), "Kisumu");
    await userEvent.type(screen.getByLabelText("Wrong answer 3"), "Nakuru");

    await userEvent.click(screen.getByRole("button", { name: "Save and next question" }));

    await waitFor(() => expect(saveQuestion).toHaveBeenCalledTimes(1));
    expect(saveQuestion.mock.calls[0][0]).toEqual({
      nightId: NIGHT,
      roundId: ROUND,
      questionId: undefined,
      question: { type: "button", text: "Capital of Kenya?", answer: "Nairobi", options: ["Nairobi", "Mombasa", "Kisumu", "Nakuru"] },
      allowVenueRepeat: false,
    });
    expect(await screen.findByText("Question 3 of 3")).toBeInTheDocument();
    expect(screen.getByLabelText("Question")).toHaveValue("");
    expect(screen.getByRole("button", { name: "Save and finish round" })).toBeInTheDocument();
  });

  it("switches type and saves a Range question", async () => {
    render(<QuestionEditor target={target} onClose={() => {}} />);
    await chooseType("Range");
    expect(screen.getByRole("combobox", { name: "Question type" })).toHaveTextContent("Range");

    await userEvent.type(screen.getByLabelText("Question"), "How tall is Mt Kenya?");
    await userEvent.type(screen.getByLabelText("Correct number"), "5199");
    await userEvent.type(screen.getByLabelText("Unit"), "m");
    await userEvent.type(screen.getByLabelText("Accept from"), "5000");
    await userEvent.type(screen.getByLabelText("Accept up to"), "5400");
    await userEvent.click(screen.getByRole("button", { name: "Save and next question" }));

    await waitFor(() =>
      expect(saveQuestion.mock.calls[0]?.[0].question).toEqual({ type: "range", text: "How tall is Mt Kenya?", value: 5199, min: 5000, max: 5400, unit: "m" }),
    );
  });

  it("marks Checkbox options correct or wrong", async () => {
    render(<QuestionEditor target={target} onClose={() => {}} />);
    await chooseType("Checkbox");
    await userEvent.type(screen.getByLabelText("Question"), "Which are lakes?");
    for (const [index, option] of ["Victoria", "Tana", "Turkana", "Athi"].entries()) {
      await userEvent.type(screen.getByLabelText(`Option ${index + 1}`), option);
    }
    await userEvent.click(screen.getByRole("button", { name: "Option 3 is wrong. Change it." }));
    await userEvent.click(screen.getByRole("button", { name: "Save and next question" }));

    await waitFor(() => expect(saveQuestion.mock.calls[0]?.[0].question).toMatchObject({ answers: ["Victoria", "Turkana"] }));
  });

  it("edits an existing question and closes after saving", async () => {
    const onClose = vi.fn();
    const existing = { id: "33333333-3333-4333-8333-333333333333", question: { type: "typeanswer" as const, text: "Duo?", answer: "Gidi Gidi Maji Maji", alts: [] } };
    render(<QuestionEditor target={{ ...target, existing }} onClose={onClose} />);

    expect(await screen.findByText("Edit question")).toBeInTheDocument();
    expect(screen.getByLabelText("Correct answer")).toHaveValue("Gidi Gidi Maji Maji");
    await userEvent.type(screen.getByLabelText("Other accepted answer 1"), "Gidi Gidi");
    await userEvent.click(screen.getByRole("button", { name: "Save changes" }));

    await waitFor(() => expect(onClose).toHaveBeenCalled());
    expect(saveQuestion.mock.calls[0][0]).toMatchObject({ questionId: existing.id, question: { alts: ["Gidi Gidi"] } });
  });

  it("carries the answer over when the type changes, and flags what the host must fill in", async () => {
    render(<QuestionEditor target={target} onClose={() => {}} />);
    await chooseType("Type answer");
    await userEvent.type(screen.getByLabelText("Question"), "Capital of Kenya?");
    await userEvent.type(screen.getByLabelText("Correct answer"), "Nairobi");

    await chooseType("Button");

    expect(screen.getByLabelText("Question")).toHaveValue("Capital of Kenya?");
    expect(screen.getByLabelText("Correct answer")).toHaveValue("Nairobi");
    expect(screen.getByRole("status")).toHaveTextContent("Changed from Type answer to Button");
    for (const number of [1, 2, 3]) {
      const field = screen.getByLabelText(`Wrong answer ${number}`);
      expect(field).toHaveAttribute("aria-invalid", "true");
      expect(document.getElementById(field.getAttribute("aria-describedby") ?? "")).toHaveTextContent("Check this: Add three wrong answers.");
    }
    expect(screen.getByLabelText("Correct answer")).not.toHaveAttribute("aria-invalid");

    await userEvent.type(screen.getByLabelText("Wrong answer 1"), "Mombasa");
    expect(screen.getByLabelText("Wrong answer 1")).not.toHaveAttribute("aria-invalid");
  });

  it("moves a numeric answer to Range as an exact answer, leaving the optional range unflagged", async () => {
    render(<QuestionEditor target={target} onClose={() => {}} />);
    await chooseType("Type answer");
    await userEvent.type(screen.getByLabelText("Question"), "How tall is Mt Kenya?");
    await userEvent.type(screen.getByLabelText("Correct answer"), "5199");

    await chooseType("Range");

    expect(screen.getByLabelText("Correct number")).toHaveValue("5199");
    expect(screen.getByLabelText("Correct number")).not.toHaveAttribute("aria-invalid");
    expect(screen.getByLabelText("Accept from")).not.toHaveAttribute("aria-invalid");
    expect(screen.getByLabelText("Accept up to")).not.toHaveAttribute("aria-invalid");
  });

  it("switching back restores the draft as it was, until it's saved", async () => {
    render(<QuestionEditor target={target} onClose={() => {}} />);
    await userEvent.type(await screen.findByLabelText("Question"), "Capital of Kenya?");
    await userEvent.type(screen.getByLabelText("Correct answer"), "Nairobi");
    await userEvent.type(screen.getByLabelText("Wrong answer 2"), "Kisumu");

    await chooseType("Type answer");
    expect(screen.queryByLabelText("Wrong answer 2")).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Switch back to Button" }));

    expect(screen.getByLabelText("Wrong answer 2")).toHaveValue("Kisumu");
    expect(screen.getByLabelText("Correct answer")).toHaveValue("Nairobi");
    expect(screen.queryByRole("status")).not.toBeInTheDocument();

    // Picking the old type again from the tiles restores it too.
    await chooseType("Range");
    await chooseType("Button");
    expect(screen.getByLabelText("Wrong answer 2")).toHaveValue("Kisumu");
  });

  it("offers AI wrong options after converting to Button, and merges them in", async () => {
    suggestForEditor.mockResolvedValue({ spec: spec({ answer: "Nairobi", options: ["Nairobi", "Mombasa", "Kisumu", "Nakuru"] }) });
    render(<QuestionEditor target={target} onClose={() => {}} />);
    await chooseType("Type answer");
    await userEvent.type(screen.getByLabelText("Question"), "Capital of Kenya?");
    await userEvent.type(screen.getByLabelText("Correct answer"), "Nairobi");
    await chooseType("Button");

    await userEvent.click(screen.getByRole("button", { name: "Suggest wrong options with AI" }));

    await waitFor(() => expect(screen.getByLabelText("Wrong answer 3")).toHaveValue("Nakuru"));
    expect(suggestForEditor.mock.calls[0][0]).toMatchObject({ task: "wrong", draft: { type: "button", correct: "Nairobi" } });
    expect(screen.getByLabelText("Wrong answer 1")).not.toHaveAttribute("aria-invalid");
  });

  it("makes no fuss when a question with no answers yet changes type", async () => {
    render(<QuestionEditor target={target} onClose={() => {}} />);
    // Only the question is written: switching loses nothing, so there's no "Changed from…" note.
    await userEvent.type(await screen.findByLabelText("Question"), "Capital of Kenya?");
    await chooseType("Checkbox");
    expect(screen.queryByText(/Changed from/)).not.toBeInTheDocument();
    expect(screen.getByLabelText("Question")).toHaveValue("Capital of Kenya?");
    expect(screen.getByLabelText("Option 1")).not.toHaveAttribute("aria-invalid");
  });

  it("shows the note once the host has written answers, then switches type", async () => {
    render(<QuestionEditor target={target} onClose={() => {}} />);
    await userEvent.type(await screen.findByLabelText("Correct answer"), "Nairobi");
    await chooseType("Type answer");
    expect(screen.getByRole("status")).toHaveTextContent("Changed from Button to Type answer");
  });

  it("saves a converted question and clears the switch notice for the next one", async () => {
    render(<QuestionEditor target={target} onClose={() => {}} />);
    await chooseType("Type answer");
    await userEvent.type(screen.getByLabelText("Question"), "Capital of Kenya?");
    await userEvent.type(screen.getByLabelText("Correct answer"), "Nairobi");
    await chooseType("Button");
    for (const [index, option] of ["Mombasa", "Kisumu", "Nakuru"].entries()) {
      await userEvent.type(screen.getByLabelText(`Wrong answer ${index + 1}`), option);
    }
    await userEvent.click(screen.getByRole("button", { name: "Save and next question" }));

    await waitFor(() => expect(saveQuestion.mock.calls[0]?.[0].question).toMatchObject({ type: "button", answer: "Nairobi" }));
    expect(await screen.findByText("Question 3 of 3")).toBeInTheDocument();
    expect(screen.queryByRole("status")).not.toBeInTheDocument();
  });

  it("shows a server error and keeps the dialog open", async () => {
    saveQuestion.mockResolvedValue({ error: "The question couldn’t be saved. Try again." });
    render(<QuestionEditor target={target} onClose={() => {}} />);
    await chooseType("Type answer");
    await userEvent.type(screen.getByLabelText("Question"), "Duo?");
    await userEvent.type(screen.getByLabelText("Correct answer"), "Gidi Gidi Maji Maji");

    await userEvent.click(screen.getByRole("button", { name: "Save and next question" }));

    expect(await screen.findByRole("alert")).toHaveTextContent("The question couldn’t be saved.");
    expect(screen.getByLabelText("Question")).toHaveValue("Duo?");
  });

  it("autocompletes the empty parts with AI and keeps what the host wrote", async () => {
    suggestForEditor.mockResolvedValue({
      spec: spec({ question: "Which city is Kenya's capital?", answer: "Nairobi", options: ["Nairobi", "Mombasa", "Kisumu", "Nakuru"] }),
    });
    render(<QuestionEditor target={target} onClose={() => {}} />);
    await userEvent.type(await screen.findByLabelText("Question"), "Capital of Kenya?");

    await userEvent.click(screen.getByRole("button", { name: "Autofill the rest with AI" }));

    await waitFor(() => expect(screen.getByLabelText("Correct answer")).toHaveValue("Nairobi"));
    expect(screen.getByLabelText("Question")).toHaveValue("Capital of Kenya?");
    expect(screen.getByLabelText("Wrong answer 3")).toHaveValue("Nakuru");
    expect(suggestForEditor.mock.calls[0][0]).toMatchObject({ nightId: NIGHT, roundId: ROUND, task: "all", draft: { type: "button", text: "Capital of Kenya?" } });
  });

  it("generates one part with AI", async () => {
    suggestForEditor.mockResolvedValue({ spec: spec({ type: "typeanswer", answer: "Nairobi", alternatives: ["Nai"] }) });
    render(<QuestionEditor target={target} onClose={() => {}} />);
    await chooseType("Type answer");
    await userEvent.type(screen.getByLabelText("Question"), "Capital of Kenya?");
    await userEvent.type(screen.getByLabelText("Correct answer"), "Nairobi");

    await userEvent.click(screen.getByRole("button", { name: "Generate other accepted answers with AI" }));

    await waitFor(() => expect(screen.getByLabelText("Other accepted answer 1")).toHaveValue("Nai"));
    expect(suggestForEditor.mock.calls[0][0].task).toBe("alternatives");
  });

  it("shows an AI failure and lets the host carry on by hand", async () => {
    suggestForEditor.mockResolvedValue({ error: "AI isn’t available right now. Try again, or carry on by hand." });
    render(<QuestionEditor target={target} onClose={() => {}} />);

    await userEvent.click(await screen.findByRole("button", { name: "Generate question with AI" }));

    expect(await screen.findByRole("alert")).toHaveTextContent("AI isn’t available right now.");
    expect(screen.getByLabelText("Question")).toBeEnabled();
  });

  it("keeps the form calm: a type dropdown, example placeholders and quiet per-part AI, with one prominent Autofill", async () => {
    render(<QuestionEditor target={target} onClose={() => {}} />);
    expect(await screen.findByLabelText("Question")).toHaveAttribute("placeholder", "Type your question");
    expect(screen.queryByPlaceholderText("Required")).not.toBeInTheDocument();
    // Per-part AI is a small sparkle icon with a spoken label, not a labelled button.
    const partAi = screen.getByRole("button", { name: "Generate question with AI" });
    expect(partAi).toHaveTextContent("");
    expect(screen.getByRole("combobox", { name: "Question type" })).toHaveTextContent("Button");
    // Each part keeps its coloured boundary: green for the correct answer, red for wrong ones.
    expect(screen.getByLabelText("Correct answer").closest("section")).toHaveClass("border", "border-mint-400");
    expect(screen.getByLabelText("Wrong answer 1").closest("section")).toHaveClass("border", "border-danger/30");
    const isAccent = (button: HTMLElement) => button.className.includes("--color-action-accent-bg");
    expect(isAccent(partAi)).toBe(false);
    expect(screen.getAllByRole("button").filter(isAccent).map((button) => button.textContent)).toEqual(["Autofill the rest with AI"]);
  });

  it("offers no AI help on info slides", async () => {
    render(<QuestionEditor target={target} onClose={() => {}} />);
    await chooseType("Info slide");
    expect(screen.queryByRole("button", { name: /with AI/ })).not.toBeInTheDocument();
  });

  it("has no check-in on a plain info slide: that's what a poll is for", async () => {
    render(<QuestionEditor target={target} onClose={() => {}} />);
    await chooseType("Info slide");
    expect(screen.queryByLabelText("Poll choice 1")).not.toBeInTheDocument();
    expect(screen.getByLabelText("Title")).toBeInTheDocument();
  });

  it("saves a true or false question as a button question with just True and False", async () => {
    render(<QuestionEditor target={target} onClose={() => {}} />);
    await chooseType("True or false");
    expect(screen.queryByLabelText("Wrong answer 1")).not.toBeInTheDocument();
    await userEvent.type(screen.getByLabelText("Question"), "Nairobi is in Kenya?");
    await userEvent.click(screen.getByRole("button", { name: "Save and next question" }));
    expect(await screen.findByText("Pick whether the answer is True or False.")).toBeInTheDocument();
    expect(saveQuestion).not.toHaveBeenCalled();

    await userEvent.click(screen.getByRole("button", { name: "True" }));
    await userEvent.click(screen.getByRole("button", { name: "Save and next question" }));
    await waitFor(() =>
      expect(saveQuestion.mock.calls[0]?.[0].question).toEqual({ type: "button", text: "Nairobi is in Kenya?", options: ["True", "False"], answer: "True" }),
    );
    // The next question starts as true or false again.
    expect(screen.getByRole("combobox", { name: "Question type" })).toHaveTextContent("True or false");
  });

  it("opens a saved true or false question as True or false with its answer picked", async () => {
    const existing = { id: "q1", question: { type: "button" as const, text: "Is it?", options: ["True", "False"], answer: "False" } };
    render(<QuestionEditor target={{ ...target, existing }} onClose={() => {}} />);
    expect(await screen.findByRole("combobox", { name: "Question type" })).toHaveTextContent("True or false");
    expect(screen.getByRole("button", { name: "False" })).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByRole("button", { name: "True" })).toHaveAttribute("aria-pressed", "false");
  });

  it("switching between Button and True or false keeps the button answers", async () => {
    render(<QuestionEditor target={target} onClose={() => {}} />);
    await userEvent.type(await screen.findByLabelText("Correct answer"), "Nairobi");
    await chooseType("True or false");
    expect(screen.queryByLabelText("Wrong answer 1")).not.toBeInTheDocument();
    await chooseType("Button");
    expect(screen.getByLabelText("Correct answer")).toHaveValue("Nairobi");
  });

  it("opens a poll as an info slide with its check-in on and empty choices", async () => {
    render(<QuestionEditor target={target} onClose={() => {}} />);
    await chooseType("Poll");
    for (const choice of [1, 2, 3, 4]) {
      expect(screen.getByLabelText(`Poll choice ${choice}`)).toHaveValue("");
    }
    await userEvent.type(screen.getByLabelText("Question"), "Best pub snack?");
    await userEvent.click(screen.getByRole("button", { name: "Save and next question" }));
    expect(await screen.findByText("A check-in needs at least 2 choices.")).toBeInTheDocument();

    await userEvent.type(screen.getByLabelText("Poll choice 1"), "Chips");
    await userEvent.type(screen.getByLabelText("Poll choice 2"), "Nuts");
    await userEvent.click(screen.getByRole("button", { name: "Save and next question" }));
    await waitFor(() =>
      expect(saveQuestion.mock.calls[0]?.[0].question).toEqual({ type: "info", text: "Best pub snack?", body: "", checkin: { on: true, options: ["Chips", "Nuts"] } }),
    );
    expect(screen.getByRole("combobox", { name: "Question type" })).toHaveTextContent("Poll");
  });

  it("opens a saved check-in as a poll and offers no AI help on it", async () => {
    const existing = { id: "q1", question: { type: "info" as const, text: "How's it going?", body: "", checkin: { on: true, options: ["Loving it", "Too hard"] } } };
    render(<QuestionEditor target={{ ...target, existing }} onClose={() => {}} />);
    expect(await screen.findByRole("combobox", { name: "Question type" })).toHaveTextContent("Poll");
    expect(screen.getByLabelText("Poll choice 1")).toHaveValue("Loving it");
    expect(screen.queryByRole("button", { name: /with AI/ })).not.toBeInTheDocument();
  });

  it("warns before repeating a question already asked at this venue, and can save anyway", async () => {
    saveQuestion.mockResolvedValueOnce({ venueRepeat: { text: "What is the capital of Kenya?", usedOn: "2026-09-04" } }).mockResolvedValueOnce({});
    render(<QuestionEditor target={target} onClose={() => {}} />);
    await chooseType("Type answer");
    await userEvent.type(screen.getByLabelText("Question"), "Capital of Kenya?");
    await userEvent.type(screen.getByLabelText("Correct answer"), "Nairobi");
    await userEvent.click(screen.getByRole("button", { name: "Save and next question" }));

    expect(await screen.findByText("Already asked at this venue")).toBeInTheDocument();
    expect(screen.getByText(/was asked here on 4 Sept 2026|was asked here on 4 Sep 2026/)).toBeInTheDocument();
    expect(screen.getByText("Question 2 of 3")).toBeInTheDocument();

    await userEvent.click(screen.getByRole("button", { name: "Save anyway" }));
    await waitFor(() => expect(saveQuestion.mock.calls[1]?.[0].allowVenueRepeat).toBe(true));
    expect(await screen.findByText("Question 3 of 3")).toBeInTheDocument();
  });

  it("asks before closing with a typed question, but not after only picking a type", async () => {
    const onClose = vi.fn();
    render(<QuestionEditor target={target} onClose={onClose} />);
    await userEvent.type(await screen.findByLabelText("Question"), "Capital of Kenya?");
    await userEvent.keyboard("{Escape}");
    expect(await screen.findByRole("alertdialog", { name: "Discard unsaved changes?" })).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Keep editing" }));
    expect(onClose).not.toHaveBeenCalled();

    await userEvent.clear(screen.getByLabelText("Question"));
    await userEvent.click(screen.getByRole("button", { name: "Cancel" }));
    expect(onClose).toHaveBeenCalledOnce();
  });

  it("asks before discarding edits to an info slide's text", async () => {
    const onClose = vi.fn();
    const existing = { id: "q1", question: { type: "info" as const, text: "Break", body: "Happy hour", image: null, checkin: null } };
    render(<QuestionEditor target={{ ...target, existing } as unknown as EditorTarget} onClose={onClose} />);
    await userEvent.type(await screen.findByLabelText("Text"), " till 9");
    await userEvent.keyboard("{Escape}");
    await userEvent.click(await screen.findByRole("button", { name: "Discard and leave" }));
    await waitFor(() => expect(onClose).toHaveBeenCalledOnce());
  });

  describe("music questions", () => {
    beforeEach(() => lookUpYouTubeVideo.mockReset().mockResolvedValue({ title: "Gidi Gidi Maji Maji – Unbwogable (Official Video)", song: "Unbwogable", artist: "Gidi Gidi Maji Maji" }));

    it("fills the song from the pasted link, reads its start time, and saves the clip", async () => {
      render(<QuestionEditor target={target} onClose={() => {}} />);
      await chooseType("Music");
      // Music gets no AI help, as the host asked.
      expect(screen.queryByRole("button", { name: /Autofill/ })).not.toBeInTheDocument();
      await userEvent.click(screen.getByLabelText("YouTube clip"));
      await userEvent.paste("https://youtu.be/dQw4w9WgXcQ?t=83");

      expect(await screen.findByText("Found “Gidi Gidi Maji Maji – Unbwogable (Official Video)”. Check the song and artist below.")).toBeInTheDocument();
      expect(screen.getByLabelText("Song title")).toHaveValue("Unbwogable");
      expect(screen.getByLabelText("Starts at")).toHaveValue("1:23");
      expect(screen.getByRole("link", { name: /Check the clip on YouTube/ })).toHaveAttribute("href", "https://www.youtube.com/watch?v=dQw4w9WgXcQ&t=83s");

      await userEvent.click(screen.getByRole("button", { name: "Save and next question" }));
      await waitFor(() =>
        expect(saveQuestion.mock.calls[0]?.[0].question).toEqual({
          type: "music",
          text: "Name the song",
          videoId: "dQw4w9WgXcQ",
          start: 83,
          duration: 8,
          song: { answer: "Unbwogable", alts: [] },
        }),
      );
    });

    it("asks for both and swaps in the matching prompt, keeping the artist it found", async () => {
      render(<QuestionEditor target={target} onClose={() => {}} />);
      await chooseType("Music");
      await userEvent.click(screen.getByLabelText("YouTube clip"));
      await userEvent.paste("https://www.youtube.com/watch?v=dQw4w9WgXcQ");
      await screen.findByText(/Found/);
      await userEvent.click(screen.getByRole("button", { name: "Both (1 point each)" }));

      expect(screen.getByLabelText("Question")).toHaveValue("Name the song and the artist");
      expect(screen.getByLabelText("Artist")).toHaveValue("Gidi Gidi Maji Maji");
    });

    it("explains a link that isn't YouTube", async () => {
      render(<QuestionEditor target={target} onClose={() => {}} />);
      await chooseType("Music");
      await userEvent.click(screen.getByLabelText("YouTube clip"));
      await userEvent.paste("https://vimeo.com/123");
      await userEvent.type(screen.getByLabelText("Song title"), "Unbwogable");
      await userEvent.click(screen.getByRole("button", { name: "Save and next question" }));
      expect(await screen.findByRole("alert")).toHaveTextContent("That isn’t a YouTube video link.");
      expect(lookUpYouTubeVideo).not.toHaveBeenCalled();
    });
  });
});
