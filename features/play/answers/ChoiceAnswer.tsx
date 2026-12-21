import { useState } from "react";
import { Button } from "@/components/ui/button";
import { CircleCheckIcon, CircleIcon, SquareCheckIcon, SquareIcon } from "@/components/icons";
import { Toggle } from "@/components/ui/inputs/toggle";
import { LETTERS, type AnswerProps } from "./answerTypes";

/** Single-choice (button) question: one toggle per option. */
export function ButtonAnswer({ question, onSave, disabled = false }: Readonly<AnswerProps>) {
  const [chosen, setChosen] = useState<string | null>(null);
  const options = question.options ?? [];
  const selectedIndex = options.indexOf(chosen ?? "");
  return (
    <div className="grid gap-2">
      <p className="text-sm text-ink-600">Choose an answer, then lock it in. You can change your selection until you confirm.</p>
      {options.map((option, index) => {
        const isChosen = chosen === option;
        return (
          <Toggle key={option} variant="option" size="lg" disabled={disabled} pressed={isChosen} onPressedChange={() => setChosen(option)}>
            {isChosen ? <CircleCheckIcon aria-hidden /> : <CircleIcon aria-hidden />}
            <span className="min-w-0 break-words">{LETTERS[index]}. {option}</span>
          </Toggle>
        );
      })}
      {chosen !== null && <p className="text-sm font-bold break-words">Selected: {LETTERS[selectedIndex]}. {chosen}</p>}
      <Button className="w-full" disabled={disabled || chosen === null} onClick={() => chosen !== null && onSave(chosen)}>
        Lock in answer
      </Button>
    </div>
  );
}

/** Multi-choice (checkbox) question: tick every right option, then lock them in (final). */
export function CheckboxAnswer({ question, onSave, disabled = false }: Readonly<AnswerProps>) {
  const [chosen, setChosen] = useState<string[]>([]);
  return (
    <div className="grid gap-2">
      <p className="text-sm text-ink-600">
        Tick every answer that’s right, then lock it in. You can’t change it
        after.
      </p>
      {(question.options ?? []).map((option, index) => {
        const isChosen = chosen.includes(option);
        return (
          <Toggle
            key={option}
            variant="option"
            size="lg"
            disabled={disabled}
            pressed={isChosen}
            onPressedChange={() =>
              setChosen(
                isChosen
                  ? chosen.filter((item) => item !== option)
                  : [...chosen, option],
              )
            }
            className="data-pressed:bg-type-checkbox-bg data-pressed:text-type-checkbox-fg"
          >
            {isChosen ? (
              <SquareCheckIcon aria-hidden />
            ) : (
              <SquareIcon aria-hidden />
            )}
            <span className="min-w-0 break-words">{LETTERS[index]}. {option}</span>
          </Toggle>
        );
      })}
      <Button
        className="w-full"
        disabled={disabled || !chosen.length}
        onClick={() => onSave(options(chosen, question.options))}
      >
        Submit answer
      </Button>
    </div>
  );
}

/** The ticked options in the order they're listed. */
function options(chosen: string[], listed: string[] | null): string[] {
  return (listed ?? []).filter((option) => chosen.includes(option));
}
