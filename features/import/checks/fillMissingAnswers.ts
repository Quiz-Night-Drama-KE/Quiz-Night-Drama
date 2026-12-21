import { draftFromSpec } from "@/lib/ai/questionSpec";
import type { ImportItem } from "@/lib/import/items";
import type { QuestionDraft } from "@/lib/questions/types";
import type { MissingAnswer } from "../importTypes";
import { suggestMissingAnswers } from "./suggestions";

const withFileOptions = (draft: QuestionDraft) => (draft.options?.length ? { options: draft.options } : {});

/** Asks AI for the answers these items lack (up to 30), keeping each file's own question and options. */
export async function fillMissingAnswers(needsAnswer: ImportItem[]): Promise<{ filled: Record<number, QuestionDraft>; error?: string }> {
  const filled: Record<number, QuestionDraft> = {};
  const result = await suggestMissingAnswers(
    needsAnswer.slice(0, 30).map(({ draft }) => ({
      type: draft.type as MissingAnswer["type"],
      text: draft.text ?? "",
      ...withFileOptions(draft),
    })),
  );
  result.answers?.forEach((spec, index) => {
    const candidate = needsAnswer[index];
    if (!spec || !candidate) return;
    filled[candidate.index] = { ...draftFromSpec(spec), text: candidate.draft.text, ...withFileOptions(candidate.draft) };
  });
  return { filled, ...(result.error ? { error: result.error } : {}) };
}
