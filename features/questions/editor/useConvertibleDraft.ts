"use client";

import { useState } from "react";
import { valuesDiffer } from "@/lib/forms/dirtiness";
import { type AttentionField, convertDraft } from "@/lib/questions/convert";
import { draftForKind, type QuestionDraft, withKind } from "@/lib/questions/draft";
import { kindOfDraft, type QuestionKind, typeOfKind } from "@/lib/questions/kinds";
import type { QuestionType } from "@/lib/questions/types";

/** The editor parts that need a look after a type change, each with what to look at. */
export type AttentionMap = Partial<Record<AttentionField, string>>;

type State = {
  draft: QuestionDraft;
  attention: AttentionMap;
  /** The drafts left behind by switching away, by type, so switching back restores them. */
  left: Partial<Record<QuestionType, QuestionDraft>>;
  /** The kind before the latest switch, while it can still be undone. */
  switchedFrom: QuestionKind | null;
  /** The draft as the latest switch left it; restoring from `left` only makes sense while it is untouched. */
  justSwitched: QuestionDraft | null;
};

/** Which attention parts a change to the draft settles. */
const SETTLES: Partial<Record<keyof QuestionDraft, AttentionField>> = {
  correct: "correct",
  wrong: "wrong",
  checkboxOptions: "options",
  value: "value",
  min: "range",
  max: "range",
  items: "items",
};

const withoutSettled = (attention: AttentionMap, changedKeys: (keyof QuestionDraft)[]): AttentionMap => {
  const next = { ...attention };
  for (const key of changedKeys) {
    const field = SETTLES[key];
    if (field) delete next[field];
  }
  return next;
};

/**
 * The editor's draft, plus changing its type. Changing type carries over what still fits and
 * lists what needs attention; switching back to a type the host just left restores that draft
 * (with the current question text), so a switch is never a loss.
 */
export function useConvertibleDraft(initial: QuestionDraft) {
  const [state, setState] = useState<State>({ draft: initial, attention: {}, left: {}, switchedFrom: null, justSwitched: null });

  const update = (change: Partial<QuestionDraft>) =>
    setState((previous) => ({ ...previous, draft: { ...previous.draft, ...change }, attention: withoutSettled(previous.attention, Object.keys(change) as (keyof QuestionDraft)[]) }));

  const switchTo = (previous: State, toKind: QuestionKind, isUndo = false): State => {
    const fromKind = kindOfDraft(previous.draft);
    if (fromKind === toKind) return previous;
    const to = typeOfKind(toKind);
    const from = previous.draft.type;
    // Button and true or false (info slide and poll) are one type: nothing is converted, so nothing is lost or undone.
    if (from === to) return { ...previous, draft: withKind(previous.draft, toKind), attention: {}, switchedFrom: null, justSwitched: null };
    // Switching away from a type with no answers loses nothing, so there's nothing to report or undo.
    // Answers the host wrote earlier for the type they're returning to still come back.
    if (!isUndo && !hasAnswerWork(previous.draft)) {
      const draft = withKind({ ...(previous.left[to] ?? draftForKind(toKind)), text: previous.draft.text }, toKind);
      return { ...previous, draft, attention: {}, switchedFrom: null, justSwitched: null };
    }
    const left = { ...previous.left, [from]: previous.draft };
    const restored = previous.left[to];
    const isUntouched = !!previous.justSwitched && !valuesDiffer({ ...previous.draft, text: "" }, { ...previous.justSwitched, text: "" });
    if (restored && (isUndo || isUntouched)) {
      const draft = withKind({ ...restored, text: previous.draft.text }, toKind);
      return { draft, attention: {}, left, switchedFrom: isUndo ? null : fromKind, justSwitched: isUndo ? null : draft };
    }
    const converted = convertDraft(previous.draft, to);
    const draft = withKind(converted.draft, toKind);
    return {
      draft,
      attention: Object.fromEntries(converted.attention.map(({ field, message }) => [field, message])),
      left,
      switchedFrom: fromKind,
      justSwitched: draft,
    };
  };

  /** Changes the question to another kind, e.g. "True or false", which is a button question with only True and False. */
  const changeKind = (to: QuestionKind) => setState((previous) => switchTo(previous, to));

  const changeType = (to: QuestionType) => changeKind(to);

  /** Goes back to the type before the latest switch, with the draft the host had then. */
  const undoSwitch = () =>
    setState((previous) => (previous.switchedFrom ? switchTo(previous, previous.switchedFrom, true) : previous));

  /** Forgets the switch history, e.g. once the question is saved. */
  const reset = (draft: QuestionDraft) => setState({ draft, attention: {}, left: {}, switchedFrom: null, justSwitched: null });

  /** Applies a change from outside the form, such as an AI suggestion; parts it fills in stop being flagged. */
  const replace = (change: (current: QuestionDraft) => QuestionDraft) =>
    setState((previous) => {
      const draft = change(previous.draft);
      const changed = (Object.keys(draft) as (keyof QuestionDraft)[]).filter((key) => draft[key] !== previous.draft[key]);
      return { ...previous, draft, attention: withoutSettled(previous.attention, changed) };
    });

  return {
    draft: state.draft,
    attention: state.attention,
    switchedFrom: state.switchedFrom,
    update,
    changeType,
    changeKind,
    undoSwitch,
    reset,
    replace,
  };
}

export type ConvertibleDraft = ReturnType<typeof useConvertibleDraft>;

/** Whether the host has written anything beyond the question itself (answers, options, a range…), which a type switch could change. */
export function hasAnswerWork(draft: QuestionDraft): boolean {
  return valuesDiffer({ ...draft, text: "" }, { ...draftForKind(kindOfDraft(draft)), text: "" });
}
