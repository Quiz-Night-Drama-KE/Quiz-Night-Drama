"use client";

import { useId, useState, useTransition } from "react";
import { useUnsavedChanges } from "@/components/ui/unsaved-changes";
import { suggestForEditor } from "@/features/ai/actions";
import { saveQuestion, type VenueRepeat } from "@/features/night-plan/questionActions";
import { mergeSuggestion } from "@/lib/ai/editorSuggestion";
import type { FieldTask } from "@/lib/ai/prompts";
import { draftFromQuestion, emptyDraft, type QuestionDraft, questionFromDraft } from "@/lib/questions/draft";
import type { QuestionType } from "@/lib/questions/types";
import { valuesDiffer } from "@/lib/forms/dirtiness";
import type { EditorTarget } from "./editorTarget";
import type { AiHelp } from "./QuestionPart";
import { useConvertibleDraft } from "./useConvertibleDraft";

/** The editor form's draft, AI help and saving, including "save and next question". */
export function useQuestionEditor(target: EditorTarget, lastType: QuestionType, onDone: () => void) {
  const ids = useId();
  const isEditing = !!target.existing;
  const converting = useConvertibleDraft(target.existing ? draftFromQuestion(target.existing.question) : emptyDraft(lastType));
  const { draft } = converting;
  // What's there to lose: an edited question against how it was, a new one against a blank of its type.
  const [original] = useState(draft);
  useUnsavedChanges(valuesDiffer(draft, isEditing ? original : emptyDraft(draft.type)));
  const [savedHere, setSavedHere] = useState(0);
  const [problem, setProblem] = useState("");
  const [isPending, startTransition] = useTransition();
  const [aiTask, setAiTask] = useState<FieldTask | null>(null);
  const [venueRepeat, setVenueRepeat] = useState<VenueRepeat | null>(null);

  const questionNumber = target.questionCount + savedHere + 1;
  const isLastInRound = questionNumber >= target.plannedCount;
  const settle = () => {
    setProblem("");
    setVenueRepeat(null);
  };
  // The shared draft state, with the editor's own messages cleared whenever the host changes something.
  const editor = {
    ...converting,
    update: (change: Partial<QuestionDraft>) => {
      converting.update(change);
      settle();
    },
    changeType: (type: QuestionType) => {
      converting.changeType(type);
      settle();
    },
    undoSwitch: () => {
      converting.undoSwitch();
      settle();
    },
  };
  const { update } = editor;

  const askAi = async (task: FieldTask) => {
    setAiTask(task);
    setProblem("");
    const result = await suggestForEditor({ nightId: target.nightId, roundId: target.roundId, task, draft });
    setAiTask(null);
    if (result.error || !result.spec) {
      setProblem(result.error ?? "AI didn’t return a suggestion. Try again.");
      return;
    }
    const spec = result.spec;
    // Merge into the latest draft, in case the host kept typing while AI worked.
    converting.replace((current) => (current.type === spec.type ? mergeSuggestion(current, spec, task) : current));
  };
  const aiFor = (task: FieldTask): AiHelp | undefined =>
    draft.type === "info" || draft.type === "music" ? undefined : { onGenerate: () => askAi(task), isBusy: aiTask === task, isDisabled: !!aiTask || isPending };

  const save = (allowVenueRepeat = false) => {
    const result = questionFromDraft(draft);
    if ("problem" in result) {
      setProblem(result.problem);
      return;
    }
    startTransition(async () => {
      const response = await saveQuestion({
        nightId: target.nightId,
        roundId: target.roundId,
        questionId: target.existing?.id,
        question: result.question,
        allowVenueRepeat,
      });
      if (response.error) {
        setProblem(response.error);
        return;
      }
      if (response.venueRepeat) {
        setVenueRepeat(response.venueRepeat);
        return;
      }
      setVenueRepeat(null);
      if (isEditing || isLastInRound) {
        onDone();
        return;
      }
      // Next question: same type, empty fields.
      setSavedHere((count) => count + 1);
      converting.reset(emptyDraft(draft.type));
      document.getElementById(`${ids}-text`)?.focus();
    });
  };

  return { ids, editor, draft, update, problem, isPending, aiTask, askAi, aiFor, venueRepeat, save, isEditing, isLastInRound, questionNumber };
}
