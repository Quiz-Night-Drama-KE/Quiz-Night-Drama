"use client";

import { CheckIcon, PlusIcon, XIcon } from "@/components/icons";
import { Button } from "@/components/ui/button";
import { Toggle } from "@/components/ui/toggle";
import { type DraftFieldsProps, DraftInput, QuestionPart, replaceAt } from "./QuestionPart";

/** Button questions: one correct answer and three wrong ones. */
export function ButtonFields({ ids, draft, update, aiFor }: Readonly<DraftFieldsProps>) {
  return (
    <>
      <QuestionPart tone="correct" label="Correct answer" labelFor={`${ids}-correct`} ai={aiFor("correct")}>
        <DraftInput id={`${ids}-correct`} value={draft.correct} placeholder="Required" onValueChange={(correct) => update({ correct })} />
      </QuestionPart>
      <QuestionPart tone="wrong" label="Wrong answers" hint="Teams see all four in a random order" ai={aiFor("wrong")}>
        {draft.wrong.map((wrong, index) => (
          <DraftInput
            key={`${ids}-wrong-${index}`}
            id={`${ids}-wrong-${index}`}
            value={wrong}
            placeholder="Required"
            aria-label={`Wrong answer ${index + 1}`}
            onValueChange={(value) => update({ wrong: replaceAt(draft.wrong, index, value) })}
          />
        ))}
      </QuestionPart>
    </>
  );
}

/** Checkbox questions: four options, each marked correct or wrong. */
export function CheckboxFields({ ids, draft, update, aiFor }: Readonly<DraftFieldsProps>) {
  return (
    <QuestionPart tone="mixed" label="Answers" hint="Tap a label to mark it correct or wrong" ai={aiFor("options")}>
      {draft.checkboxOptions.map((option, index) => (
        <div key={`${ids}-option-${index}`} className="flex items-center gap-2">
          <Toggle
            pressed={option.isCorrect}
            onPressedChange={(isCorrect) => update({ checkboxOptions: replaceAt(draft.checkboxOptions, index, { ...option, isCorrect }) })}
            aria-label={`Option ${index + 1} is ${option.isCorrect ? "correct" : "wrong"}. Change it.`}
            size="sm"
            className="w-25 shrink-0 justify-center rounded-pill border-2 border-red-200 bg-red-50 text-[0.82rem] text-red-700 hover:bg-red-50 hover:text-red-700 data-pressed:border-mint-400 data-pressed:bg-mint-100 data-pressed:text-mint-700"
          >
            {option.isCorrect ? <CheckIcon aria-hidden className="size-4" /> : <XIcon aria-hidden className="size-4" />}
            {option.isCorrect ? "Correct" : "Wrong"}
          </Toggle>
          <DraftInput
            id={`${ids}-option-${index}`}
            value={option.text}
            placeholder="Required"
            aria-label={`Option ${index + 1}`}
            onValueChange={(text) => update({ checkboxOptions: replaceAt(draft.checkboxOptions, index, { ...option, text }) })}
          />
        </div>
      ))}
    </QuestionPart>
  );
}

/** Typed answers: the answer, plus other answers that also count. */
export function TypeAnswerFields({ ids, draft, update, aiFor }: Readonly<DraftFieldsProps>) {
  return (
    <>
      <QuestionPart tone="correct" label="Correct answer" labelFor={`${ids}-correct`} ai={aiFor("correct")}>
        <DraftInput id={`${ids}-correct`} value={draft.correct} placeholder="Required" onValueChange={(correct) => update({ correct })} />
      </QuestionPart>
      <QuestionPart tone="accepted" label="Other accepted answers" hint="Small typos are accepted anyway" ai={aiFor("alternatives")}>
        {draft.alts.map((alt, index) => (
          <DraftInput
            key={`${ids}-alt-${index}`}
            id={`${ids}-alt-${index}`}
            value={alt}
            placeholder="Optional, e.g. a nickname or spelling"
            aria-label={`Other accepted answer ${index + 1}`}
            onValueChange={(value) => update({ alts: replaceAt(draft.alts, index, value) })}
          />
        ))}
        <Button type="button" variant="link" size="sm" className="justify-self-start" onClick={() => update({ alts: [...draft.alts, ""] })}>
          <PlusIcon aria-hidden />
          Add another
        </Button>
      </QuestionPart>
    </>
  );
}
