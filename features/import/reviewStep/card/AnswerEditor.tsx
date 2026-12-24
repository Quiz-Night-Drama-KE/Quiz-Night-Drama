"use client";

import { useId, useState } from "react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/inputs/checkbox";
import { Input } from "@/components/ui/inputs/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select/select";
import { OrderedAnswer } from "@/features/questions/OrderedAnswer";
import { optionToReplace, withNewAnswer } from "@/lib/import/items";
import { parseNumber } from "@/lib/questions/normalize";
import type { QuestionDraft } from "@/lib/questions/types";

type AnswerEditorProps = {
  draft: QuestionDraft;
  onChange: (draft: QuestionDraft) => void;
  id: string;
  /** Out-of-date questions only: today's answer may not be one of the options, so the host can type it. */
  canTypeNewAnswer?: boolean;
};

/** Edits only the answer of an imported question, in the way that fits its type. */
export function AnswerEditor({ draft, onChange, id, canTypeNewAnswer = false }: Readonly<AnswerEditorProps>) {
  const options = draft.options ?? [];

  switch (draft.type) {
    case "button":
      return (
        <div className="grid gap-2">
        <Select value={draft.answer || null} onValueChange={(answer) => onChange({ ...draft, answer: answer ?? "" })}>
          <SelectTrigger id={id} aria-invalid={!draft.answer}>
            <SelectValue>{(answer: string | null) => answer || "Choose the correct answer…"}</SelectValue>
          </SelectTrigger>
          <SelectContent alignItemWithTrigger={false}>
            {options.map((option, index) => (
              <SelectItem key={option} value={option}>
                <span className="w-5 text-ink-600">{"ABCD"[index]}.</span>
                {option}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        {canTypeNewAnswer && <NewAnswerField draft={draft} onChange={onChange} />}
        </div>
      );
    case "checkbox": {
      const answers = new Set(draft.answers ?? []);
      return (
        <fieldset id={id} className="grid gap-2 min-[521px]:grid-cols-2">
          <legend className="sr-only">Correct options</legend>
          {options.map((option) => (
            <label key={option} className="flex cursor-pointer items-center gap-2.5 rounded-md border-[1.5px] border-ink-200 bg-white px-3 py-2.5 text-[0.95rem] font-bold has-data-checked:border-indigo-700 has-data-checked:bg-indigo-50">
              <Checkbox
                checked={answers.has(option)}
                onCheckedChange={(checked) => {
                  const next = new Set(answers);
                  if (checked) next.add(option);
                  else next.delete(option);
                  onChange({ ...draft, answers: options.filter((item) => next.has(item)) });
                }}
              />
              {option}
            </label>
          ))}
        </fieldset>
      );
    }
    case "range": {
      const numberField = (field: "value" | "min" | "max", label: string, fieldId: string) => (
        <div className="grid gap-1">
          <label htmlFor={fieldId} className="text-sm font-bold text-ink-700">
            {label}
          </label>
          <Input
            id={fieldId}
            inputMode="decimal"
            defaultValue={draft[field] ?? ""}
            onChange={(event) => onChange({ ...draft, [field]: parseNumber(event.target.value) })}
          />
        </div>
      );
      return (
        <div className="grid gap-2 min-[521px]:grid-cols-3">
          {numberField("value", "Correct number", id)}
          {numberField("min", "Lowest accepted", `${id}-min`)}
          {numberField("max", "Highest accepted", `${id}-max`)}
        </div>
      );
    }
    case "reorder":
      return <div id={id}><OrderedAnswer items={draft.items ?? []} /></div>;
    case "info":
      return null;
    default:
      return <Input id={id} value={draft.answer ?? ""} onChange={(event) => onChange({ ...draft, answer: event.target.value })} />;
  }
}

/**
 * For answers that have changed since the quiz was played: the right answer may not be one of the
 * options, so the host can type it and it takes a wrong option's place.
 */
function NewAnswerField({ draft, onChange }: Readonly<{ draft: QuestionDraft; onChange: (draft: QuestionDraft) => void }>) {
  const inputId = useId();
  const [isOpen, setIsOpen] = useState(false);
  const [value, setValue] = useState("");
  const answer = value.trim();
  const replaced = answer ? optionToReplace(draft.options ?? [], answer, draft.answer) : undefined;
  if (!isOpen) {
    return (
      <Button variant="link" size="sm" className="justify-self-start px-0" onClick={() => setIsOpen(true)}>
        Answer not in the list?
      </Button>
    );
  }
  return (
    <form
      className="grid gap-1.5"
      onSubmit={(event) => {
        event.preventDefault();
        if (!answer) return;
        onChange(withNewAnswer(draft, answer));
        setValue("");
        setIsOpen(false);
      }}
    >
      <label htmlFor={inputId} className="text-sm font-bold">
        Type the correct answer
      </label>
      <div className="flex gap-2">
        <Input id={inputId} value={value} maxLength={200} onChange={(event) => setValue(event.target.value)} placeholder="e.g. Victoria Kjær Theilvig" />
        <Button type="submit" variant="outline" size="sm" disabled={!answer} className="self-center">
          Use this answer
        </Button>
      </div>
      {replaced !== undefined && <p className="text-sm text-ink-600">It replaces “{replaced}” in the options.</p>}
    </form>
  );
}
