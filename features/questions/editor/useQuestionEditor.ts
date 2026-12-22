"use client";

import { useEffect, useId, useRef, useState, useTransition } from "react";
import { useUnsavedChanges } from "@/components/ui/unsaved-changes";
import { suggestForEditor } from "@/features/ai/actions";
import { checkForRepeat, saveQuestion, type VenueRepeat } from "@/features/questions/editor/saveQuestion";
import { mergeSuggestion } from "@/lib/ai/editorSuggestion";
import type { FieldTask } from "@/lib/ai/prompts";
import { draftForKind, draftFromQuestion, type QuestionDraft, questionFromDraft } from "@/lib/questions/draft";
import { kindOfDraft, type QuestionKind } from "@/lib/questions/kinds";
import { valuesDiffer } from "@/lib/forms/dirtiness";
import type { EditorTarget } from "./editorTarget";
import type { AiHelp } from "./QuestionPart";
import { useConvertibleDraft } from "./useConvertibleDraft";

/** The editor form's draft, AI help and saving, including "save and next question". */
export function useQuestionEditor(target: EditorTarget, lastKind: QuestionKind, onDone: () => void) {
  const ids = useId();
  const isEditing = !!target.existing;
  const converting = useConvertibleDraft(target.existing ? draftFromQuestion(target.existing.question) : draftForKind(lastKind));
  const { draft } = converting;
  // What's there to lose: an edited question against how it was, a new one against a blank of its type.
  const [original] = useState(draft);
  useUnsavedChanges(valuesDiffer(draft, isEditing ? original : draftForKind(kindOfDraft(draft))));
  const [savedHere, setSavedHere] = useState(0);
  const [problem, setProblem] = useState("");
  const [isPending, startTransition] = useTransition();
  const [aiTask, setAiTask] = useState<FieldTask | null>(null);
  const [venueRepeat, setVenueRepeat] = useState<VenueRepeat | null>(null);
  // The same question elsewhere in this night: never allowed, so Save waits until it's reworded.
  const [nightRepeat, setNightRepeat] = useState("");
  // The latest question text, so a repeat check that comes back after the host kept typing is dropped.
  const latestText = useRef(draft.text);
  useEffect(() => {
    latestText.current = draft.text;
  }, [draft.text]);

  const questionNumber = target.questionCount + savedHere + 1;
  const isLastInRound = questionNumber >= target.plannedCount;
  const settle = () => {
    setProblem("");
    setVenueRepeat(null);
    setNightRepeat("");
  };
  /** Checks the question as soon as the host leaves its box, so a repeat shows before they write the answers. */
  const checkRepeat = async () => {
    if (draft.type === "info" || draft.text.trim().length < 8) return;
    const text = draft.text;
    const found = await checkForRepeat({ nightId: target.nightId, text, questionId: target.existing?.id });
    // Ignore the answer if the host has changed the question since.
    if (latestText.current !== text) return;
    setNightRepeat(found.nightRepeat ?? "");
    setVenueRepeat(found.venueRepeat ?? null);
  };
  // The shared draft state, with the editor's own messages cleared whenever the host changes something.
  const editor = {
    ...converting,
    update: (change: Partial<QuestionDraft>) => {
      converting.update(change);
      settle();
    },
    changeKind: (kind: QuestionKind) => {
      converting.changeKind(kind);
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

  /** Saves; then, for a new question, clears the form for the next one unless `close` (or the round is full). */
  const save = (allowVenueRepeat = false, close = false) => {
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
      if (response.nightRepeat) {
        setNightRepeat(response.nightRepeat);
        return;
      }
      if (response.venueRepeat) {
        setVenueRepeat(response.venueRepeat);
        return;
      }
      setVenueRepeat(null);
      if (isEditing || isLastInRound || close) {
        onDone();
        return;
      }
      // Next question: same type, empty fields.
      setSavedHere((count) => count + 1);
      converting.reset(draftForKind(kindOfDraft(draft)));
      document.getElementById(`${ids}-text`)?.focus();
    });
  };

  return { ids, editor, draft, update, problem, isPending, aiTask, askAi, aiFor, venueRepeat, nightRepeat, checkRepeat, save, isEditing, isLastInRound, questionNumber, savedHere };
}
