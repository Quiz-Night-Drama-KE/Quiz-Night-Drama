import { useState } from "react";
import { CheckIcon } from "@/components/icons";
import { Toggle } from "@/components/ui/inputs/toggle";
import { cn } from "@/lib/utils";
import { type AnswerProps, optionTone } from "./answerTypes";
import { LockItIn } from "./LockItIn";
import { OptionTile } from "./OptionTile";

type OptionProps = {
  index: number;
  option: string;
  isChosen: boolean;
  disabled: boolean;
  onToggle: () => void;
  isMulti?: boolean;
};

function TickBox({ isTicked }: Readonly<{ isTicked: boolean }>) {
  return (
    <span
      aria-hidden
      className={cn(
        "grid size-7 shrink-0 place-items-center rounded-sm border-2 border-current transition-colors",
        isTicked ? "bg-white text-ink-900" : "bg-white text-ink-600",
      )}
    >
      {isTicked && <CheckIcon className="size-5 motion-safe:animate-in motion-safe:zoom-in-50 motion-safe:duration-150" />}
    </span>
  );
}

function Option({ index, option, isChosen, disabled, onToggle, isMulti = false }: Readonly<OptionProps>) {
  return (
    <Toggle
      variant="option"
      size="lg"
      disabled={disabled}
      pressed={isChosen}
      onPressedChange={onToggle}
      className={cn("min-h-14 gap-3 ps-2 text-lg", optionTone(index).row, isChosen && "motion-safe:animate-in motion-safe:zoom-in-95 motion-safe:duration-200")}
    >
      <OptionTile index={index} />
      <span className="min-w-0 flex-1 wrap-break-word">{option}</span>
      {isMulti ? <TickBox isTicked={isChosen} /> : isChosen && (
        <span aria-hidden className="grid size-8 shrink-0 place-items-center rounded-full border-2 border-ink-900 bg-white text-ink-900">
          <CheckIcon className="size-5" />
        </span>
      )}
    </Toggle>
  );
}

export function ButtonAnswer({ question, onSave, disabled = false }: Readonly<AnswerProps>) {
  const [chosen, setChosen] = useState<string | null>(null);
  return (
    <div className="grid gap-3">
      {(question.options ?? []).map((option, index) => (
        <Option key={option} index={index} option={option} isChosen={chosen === option} disabled={disabled} onToggle={() => setChosen(option)} />
      ))}
      <LockItIn disabled={disabled || chosen === null} onClick={() => chosen !== null && onSave(chosen)} />
    </div>
  );
}

export function CheckboxAnswer({ question, onSave, disabled = false }: Readonly<AnswerProps>) {
  const [chosen, setChosen] = useState<string[]>([]);
  return (
    <div className="grid gap-3">
      <p className="text-center text-sm font-bold text-ink-900">Tick every answer that’s right.</p>
      {(question.options ?? []).map((option, index) => {
        const isChosen = chosen.includes(option);
        return (
          <Option
            key={option}
            index={index}
            option={option}
            isChosen={isChosen}
            isMulti
            disabled={disabled}
            onToggle={() => setChosen(isChosen ? chosen.filter((item) => item !== option) : [...chosen, option])}
          />
        );
      })}
      <LockItIn disabled={disabled || !chosen.length} onClick={() => onSave(options(chosen, question.options))} />
    </div>
  );
}

function options(chosen: string[], listed: string[] | null): string[] {
  return (listed ?? []).filter((option) => chosen.includes(option));
}
