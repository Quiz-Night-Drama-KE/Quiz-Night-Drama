"use client";

import { CheckIcon, XIcon } from "@/components/icons";
import { Toggle } from "@/components/ui/toggle";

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
      className="w-24 justify-center rounded-pill border-2 border-red-200 bg-red-50 text-red-700 hover:bg-red-50 hover:text-red-700 data-pressed:border-mint-400 data-pressed:bg-mint-100 data-pressed:text-mint-700"
    >
      {isRight ? <CheckIcon aria-hidden /> : <XIcon aria-hidden />}
      {isRight ? "Right" : "Wrong"}
    </Toggle>
  );
}
