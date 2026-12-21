"use client";

import { CheckIcon, XIcon } from "@/components/icons";
import { Toggle } from "@/components/ui/inputs/toggle";

type MarkToggleProps = {
  teamName: string;
  isRight: boolean;
  disabled: boolean;
  onChange: (nextIsRight: boolean) => void;
};

/** A team's right/wrong mark on one question. */
export function MarkToggle({ teamName, isRight, disabled, onChange }: Readonly<MarkToggleProps>) {
  return (
    <Toggle
      size="sm"
      pressed={isRight}
      onPressedChange={onChange}
      aria-label={`${teamName}: marked ${isRight ? "right" : "wrong"}. Change it.`}
      disabled={disabled}
      className="w-24 justify-center rounded-pill border-2 border-danger/30 bg-danger-bg text-danger hover:bg-danger-bg hover:text-danger data-pressed:border-mint-400 data-pressed:bg-success-bg data-pressed:text-success"
    >
      {isRight ? <CheckIcon aria-hidden /> : <XIcon aria-hidden />}
      {isRight ? "Right" : "Wrong"}
    </Toggle>
  );
}
