"use client";

import { useState } from "react";
import { valuesDiffer } from "@/lib/forms/dirtiness";
import { type AttentionField, convertDraft } from "@/lib/questions/convert";
import { draftForKind, type QuestionDraft, withKind } from "@/lib/questions/draft";
import { kindOfDraft, type QuestionKind, typeOfKind } from "@/lib/questions/kinds";
import type { QuestionType } from "@/lib/questions/types";

export type AttentionMap = Partial<Record<AttentionField, string>>;

type State = {
  draft: QuestionDraft;
  attention: AttentionMap;
  left: Partial<Record<QuestionType, QuestionDraft>>;
  switchedFrom: QuestionKind | null;
  justSwitched: QuestionDraft | null;
};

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

export function useConvertibleDraft(initial: QuestionDraft) {
  const [state, setState] = useState<State>({ draft: initial, attention: {}, left: {}, switchedFrom: null, justSwitched: null });

  const update = (change: Partial<QuestionDraft>) =>
    setState((previous) => ({ ...previous, draft: { ...previous.draft, ...change }, attention: withoutSettled(previous.attention, Object.keys(change) as (keyof QuestionDraft)[]) }));

  const switchTo = (previous: State, toKind: QuestionKind, isUndo = false): State => {
    const fromKind = kindOfDraft(previous.draft);
    if (fromKind === toKind) return previous;
    const to = typeOfKind(toKind);
    const from = previous.draft.type;
    if (from === to) return { ...previous, draft: withKind(previous.draft, toKind), attention: {}, switchedFrom: null, justSwitched: null };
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

  const changeKind = (to: QuestionKind) => setState((previous) => switchTo(previous, to));

  const changeType = (to: QuestionType) => changeKind(to);

  const undoSwitch = () =>
    setState((previous) => (previous.switchedFrom ? switchTo(previous, previous.switchedFrom, true) : previous));

  const reset = (draft: QuestionDraft) => setState({ draft, attention: {}, left: {}, switchedFrom: null, justSwitched: null });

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

export function hasAnswerWork(draft: QuestionDraft): boolean {
  return valuesDiffer({ ...draft, text: "" }, { ...draftForKind(kindOfDraft(draft)), text: "" });
}
