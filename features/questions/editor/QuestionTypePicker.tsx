"use client";

import { QUESTION_TYPE_TILE_ICONS } from "@/components/icons";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select/select";
import { QUESTION_KINDS, type QuestionKind } from "@/lib/questions/kinds";
import { cn } from "@/lib/utils";
import { QUESTION_TYPE_INFO } from "../questionTypes";

const TILE_COLOURS = {
  button: "bg-type-button-bg text-type-button-fg",
  checkbox: "bg-type-checkbox-bg text-type-checkbox-fg",
  reorder: "bg-type-reorder-bg text-type-reorder-fg",
  range: "bg-type-range-bg text-type-range-fg",
  typeanswer: "bg-type-typeanswer-bg text-type-typeanswer-fg",
  music: "bg-type-music-bg text-type-music-fg",
  "info-slide": "bg-type-info-bg text-type-info-fg",
} as const;

function TypeOption({ type }: Readonly<{ type: QuestionKind }>) {
  const { label, chip } = QUESTION_TYPE_INFO[type];
  const Icon = QUESTION_TYPE_TILE_ICONS[type];
  return (
    <span className="flex items-center gap-2">
      <span className={cn("grid size-6 shrink-0 place-items-center rounded-sm", TILE_COLOURS[chip])}>
        <Icon aria-hidden className="size-4" />
      </span>
      {label}
    </span>
  );
}

type QuestionTypePickerProps = { labelId: string; value: QuestionKind; onChange: (type: QuestionKind) => void; types?: readonly QuestionKind[]; /** Label above a full-width dropdown, to sit in a grid beside another field. */ stacked?: boolean };

/** One compact dropdown for the question type: most questions stay "Button", so the tiles were mostly noise. */
export function QuestionTypePicker({ labelId, value, onChange, types = QUESTION_KINDS, stacked = false }: Readonly<QuestionTypePickerProps>) {
  return (
    <div className={stacked ? "grid gap-1" : "flex items-center gap-3"}>
      <label id={labelId} htmlFor={`${labelId}-trigger`} className="text-sm font-bold">
        Question type
      </label>
      <Select value={value} onValueChange={(type) => type && onChange(type as QuestionKind)}>
        <SelectTrigger id={`${labelId}-trigger`} aria-labelledby={labelId} className={stacked ? "w-full" : "w-auto min-w-48"}>
          <SelectValue>{(type: QuestionKind) => <TypeOption type={type} />}</SelectValue>
        </SelectTrigger>
        <SelectContent alignItemWithTrigger={false}>
          {types.map((type) => (
            <SelectItem key={type} value={type}>
              <TypeOption type={type} />
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}
