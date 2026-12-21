"use client";

import { CheckIcon, PlusIcon, XIcon } from "@/components/icons";
import { Button } from "@/components/ui/button";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/inputs/toggle-group";
import { Toggle } from "@/components/ui/inputs/toggle";
import { TRUE_FALSE_OPTIONS } from "@/lib/questions/kinds";
import { attentionFor, attentionInputProps, type DraftFieldsProps, DraftInput, flaggedAt, QuestionPart, replaceAt } from "../editor/QuestionPart";

/** Button questions: one correct answer and three wrong ones. */
export function ButtonFields({ ids, draft, update, aiFor, attention }: Readonly<DraftFieldsProps>) {
  const correctNote = attentionFor(ids, attention, "correct");
  const wrongNote = attentionFor(ids, attention, "wrong");
  return (
    <>
      <QuestionPart tone="correct" label="Correct answer" labelFor={`${ids}-correct`} ai={aiFor("correct")} attention={correctNote}>
        <DraftInput id={`${ids}-correct`} value={draft.correct} placeholder="The right answer" onValueChange={(correct) => update({ correct })} {...attentionInputProps(correctNote)} />
      </QuestionPart>
      <QuestionPart tone="wrong" label="Wrong answers" hint="Teams see all four in a random order" ai={aiFor("wrong")} attention={wrongNote}>
        <div className="grid gap-2 min-[600px]:grid-cols-3">
        {draft.wrong.map((wrong, index) => (
          <DraftInput
            key={`${ids}-wrong-${index}`}
            id={`${ids}-wrong-${index}`}
            value={wrong}
            placeholder="A wrong answer"
            aria-label={`Wrong answer ${index + 1}`}
            onValueChange={(value) => update({ wrong: replaceAt(draft.wrong, index, value) })}
            {...attentionInputProps(wrongNote, flaggedAt(draft.wrong, index))}
          />
        ))}
        </div>
      </QuestionPart>
    </>
  );
}

/** Checkbox questions: four options, each marked correct or wrong. */
export function CheckboxFields({ ids, draft, update, aiFor, attention }: Readonly<DraftFieldsProps>) {
  const note = attentionFor(ids, attention, "options");
  const texts = draft.checkboxOptions.map((option) => option.text);
  return (
    <QuestionPart tone="mixed" label="Answers" hint="Tap a label to mark it correct or wrong" ai={aiFor("options")} attention={note}>
      {draft.checkboxOptions.map((option, index) => (
        <div key={`${ids}-option-${index}`} className="flex items-center gap-2">
          <Toggle
            pressed={option.isCorrect}
            onPressedChange={(isCorrect) => update({ checkboxOptions: replaceAt(draft.checkboxOptions, index, { ...option, isCorrect }) })}
            aria-label={`Option ${index + 1} is ${option.isCorrect ? "correct" : "wrong"}. Change it.`}
            size="sm"
            className="w-25 shrink-0 justify-center rounded-pill border-2 border-danger/30 bg-danger-bg text-[0.82rem] text-danger hover:bg-danger-bg hover:text-danger data-pressed:border-mint-400 data-pressed:bg-success-bg data-pressed:text-success"
          >
            {option.isCorrect ? <CheckIcon aria-hidden className="size-4" /> : <XIcon aria-hidden className="size-4" />}
            {option.isCorrect ? "Correct" : "Wrong"}
          </Toggle>
          <DraftInput
            id={`${ids}-option-${index}`}
            value={option.text}
            placeholder="An option"
            aria-label={`Option ${index + 1}`}
            onValueChange={(text) => update({ checkboxOptions: replaceAt(draft.checkboxOptions, index, { ...option, text }) })}
            {...attentionInputProps(note, flaggedAt(texts, index))}
          />
        </div>
      ))}
    </QuestionPart>
  );
}

/** Typed answers: the answer, plus other answers that also count. */
export function TypeAnswerFields({ ids, draft, update, aiFor, attention }: Readonly<DraftFieldsProps>) {
  const note = attentionFor(ids, attention, "correct");
  return (
    <>
      <QuestionPart tone="correct" label="Correct answer" labelFor={`${ids}-correct`} ai={aiFor("correct")} attention={note}>
        <DraftInput id={`${ids}-correct`} value={draft.correct} placeholder="The right answer" onValueChange={(correct) => update({ correct })} {...attentionInputProps(note)} />
      </QuestionPart>
      <QuestionPart tone="accepted" label="Other accepted answers" hint="Spelling must match exactly: add common spellings here" ai={aiFor("alternatives")}>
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
        <Button type="button" variant="outline" size="sm" className="justify-self-start" onClick={() => update({ alts: [...draft.alts, ""] })}>
          <PlusIcon aria-hidden />
          Add another
        </Button>
      </QuestionPart>
    </>
  );
}

/** True or false: the options are fixed, so the host only picks which one is right. */
export function TrueFalseFields({ draft, update }: Readonly<DraftFieldsProps>) {
  return (
    <QuestionPart tone="correct" label="Correct answer" hint="Teams see True and False">
      <ToggleGroup
        aria-label="Correct answer"
        value={draft.trueFalseAnswer ? [draft.trueFalseAnswer] : []}
        onValueChange={(values: string[]) => {
          const chosen = TRUE_FALSE_OPTIONS.find((option) => option === values.at(-1));
          if (chosen) update({ trueFalseAnswer: chosen });
        }}
      >
        {TRUE_FALSE_OPTIONS.map((option) => (
          <ToggleGroupItem key={option} value={option} variant="tile" size="sm" className="w-28 justify-center">
            {draft.trueFalseAnswer === option && <CheckIcon aria-hidden />}
            {option}
          </ToggleGroupItem>
        ))}
      </ToggleGroup>
    </QuestionPart>
  );
}
