"use client";

import { attentionFor, attentionInputProps, type DraftFieldsProps, DraftInput, flaggedAt, QuestionPart, replaceAt } from "../editor/QuestionPart";

/** Range questions: the correct number and the range that still counts as right. */
export function RangeFields({ ids, draft, update, aiFor, attention }: Readonly<DraftFieldsProps>) {
  const valueNote = attentionFor(ids, attention, "value");
  const rangeNote = attentionFor(ids, attention, "range");
  return (
    <>
      <QuestionPart tone="correct" label="Correct number" ai={aiFor("correct")} attention={valueNote}>
        <div className="grid gap-2 min-[521px]:grid-cols-2">
          <DraftInput
            id={`${ids}-value`}
            value={draft.value}
            placeholder="The correct number"
            inputMode="decimal"
            aria-label="Correct number"
            onValueChange={(value) => update({ value })}
            {...attentionInputProps(valueNote)}
          />
          <DraftInput id={`${ids}-unit`} value={draft.unit} placeholder="Unit, optional: km, years, %" aria-label="Unit" onValueChange={(unit) => update({ unit })} />
        </div>
      </QuestionPart>
      <QuestionPart tone="accepted" label="Accepted range" hint="Optional. Leave blank for exact answers like a year" attention={rangeNote}>
        <div className="grid gap-2 min-[521px]:grid-cols-2">
          <DraftInput
            id={`${ids}-min`}
            value={draft.min}
            placeholder="Lowest (optional)"
            inputMode="decimal"
            aria-label="Accept from"
            onValueChange={(min) => update({ min })}
            {...attentionInputProps(rangeNote, flaggedAt([draft.min, draft.max], 0))}
          />
          <DraftInput
            id={`${ids}-max`}
            value={draft.max}
            placeholder="Highest (optional)"
            inputMode="decimal"
            aria-label="Accept up to"
            onValueChange={(max) => update({ max })}
            {...attentionInputProps(rangeNote, flaggedAt([draft.min, draft.max], 1))}
          />
        </div>
      </QuestionPart>
    </>
  );
}

/** Reorder questions: up to four items, written in the correct order. */
export function ReorderFields({ ids, draft, update, aiFor, attention }: Readonly<DraftFieldsProps>) {
  const note = attentionFor(ids, attention, "items");
  return (
    <QuestionPart tone="correct" label="Items in the correct order" hint="Teams see them shuffled" ai={aiFor("items")} attention={note}>
      {draft.items.map((item, index) => (
        <div key={`${ids}-item-${index}`} className="flex items-center gap-2">
          <span aria-hidden className="grid size-7 shrink-0 place-items-center rounded-full bg-success-bg font-extrabold text-success">
            {index + 1}
          </span>
          <DraftInput
            id={`${ids}-item-${index}`}
            value={item}
            placeholder={index < 2 ? `Item ${index + 1}` : `Item ${index + 1} (optional)`}
            aria-label={`Item ${index + 1}`}
            onValueChange={(value) => update({ items: replaceAt(draft.items, index, value) })}
            {...attentionInputProps(note)}
          />
        </div>
      ))}
    </QuestionPart>
  );
}
