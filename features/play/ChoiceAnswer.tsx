import { CircleCheckIcon, CircleIcon, SquareCheckIcon, SquareIcon } from "@/components/icons";
import { Toggle } from "@/components/ui/toggle";
import { LETTERS, type AnswerProps } from "./answerTypes";

/** Single-choice (button) question: one toggle per option. */
export function ButtonAnswer({ question, onSave }: Readonly<AnswerProps>) {
  return (
    <div className="grid gap-2">
      {(question.options ?? []).map((option, index) => {
        const isChosen = question.myAnswer === option;
        return (
          <Toggle key={option} variant="option" pressed={isChosen} onPressedChange={() => onSave(option)}>
            {isChosen ? <CircleCheckIcon aria-hidden /> : <CircleIcon aria-hidden />}
            {LETTERS[index]}. {option}
          </Toggle>
        );
      })}
    </div>
  );
}

/** Multi-choice (checkbox) question: each toggle adds or removes its option from the saved set. */
export function CheckboxAnswer({ question, onSave }: Readonly<AnswerProps>) {
  const chosen = Array.isArray(question.myAnswer) ? question.myAnswer : [];
  return (
    <div className="grid gap-2">
      <p className="text-sm text-ink-600">Pick every answer that’s right.</p>
      {(question.options ?? []).map((option, index) => {
        const isChosen = chosen.includes(option);
        return (
          <Toggle
            key={option}
            variant="option"
            pressed={isChosen}
            onPressedChange={() => onSave(isChosen ? chosen.filter((item) => item !== option) : [...chosen, option])}
            className="data-pressed:bg-type-checkbox-bg data-pressed:text-type-checkbox-fg"
          >
            {isChosen ? <SquareCheckIcon aria-hidden /> : <SquareIcon aria-hidden />}
            {LETTERS[index]}. {option}
          </Toggle>
        );
      })}
    </div>
  );
}
