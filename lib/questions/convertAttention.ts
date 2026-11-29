import type { Attention } from "./convert";
import type { QuestionDraft } from "./draft";
import { filled, optionTexts, trim } from "./convertCarryOver";
import type { QuestionType } from "./types";

/** What the converted draft still lacks, in the host's words. */
export function missingParts(draft: QuestionDraft): Attention[] {
  switch (draft.type) {
    case "button":
      return [
        ...(trim(draft.correct) ? [] : [{ field: "correct" as const, message: "Add the correct answer." }]),
        ...(filled(draft.wrong) === 3 ? [] : [{ field: "wrong" as const, message: "Add three wrong answers." }]),
      ];
    case "checkbox":
      return [
        ...(filled(draft.checkboxOptions.map((option) => option.text)) < 4 ? [{ field: "options" as const, message: "Fill in all four options." }] : []),
        ...(draft.checkboxOptions.some((option) => option.isCorrect && trim(option.text)) ? [] : [{ field: "options" as const, message: "Mark at least one option as correct." }]),
      ];
    case "typeanswer":
      return trim(draft.correct) ? [] : [{ field: "correct", message: "Add the answer." }];
    case "range":
      return [
        ...(trim(draft.value) ? [] : [{ field: "value" as const, message: "Add the correct number. The old answer wasn’t a plain number." }]),
      ];
    case "reorder":
      return filled(draft.items) >= 2 ? [] : [{ field: "items", message: "Add 2 to 4 items in the correct order." }];
    case "music":
      return trim(draft.song) ? [] : [{ field: "correct", message: "Add the song title, then paste the YouTube link." }];
    case "info":
      return [];
  }
}

/** Parts that were carried over but need a second look because their meaning changed. */
export function doubtfulParts(from: QuestionDraft, to: QuestionType): Attention[] {
  if (to === "reorder" && (from.type === "button" || from.type === "checkbox") && filled(optionTexts(from)) > 0) {
    return [{ field: "items", message: "These came from the options. Put them in the correct order." }];
  }
  if (to === "button" && from.type === "checkbox") {
    const correctCount = from.checkboxOptions.filter((option) => option.isCorrect && trim(option.text)).length;
    if (correctCount > 1) return [{ field: "correct", message: "Several options were correct. Pick the one correct option; the rest are now wrong answers." }];
  }
  if (to === "button" && from.type === "reorder" && filled(from.items)) {
    return [{ field: "correct", message: "The items had an order, not a right answer. Pick the one correct option." }];
  }
  if (to === "checkbox" && from.type === "reorder" && filled(from.items)) {
    return [{ field: "options", message: "These came from the items. Mark the correct options." }];
  }
  return [];
}
