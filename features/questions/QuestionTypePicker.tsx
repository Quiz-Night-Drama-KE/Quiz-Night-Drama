"use client";

import { QUESTION_TYPE_TILE_ICONS } from "@/components/icons";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { QUESTION_TYPES, type QuestionType } from "@/lib/questions/types";
import { cn } from "@/lib/utils";
import { QUESTION_TYPE_INFO } from "./questionTypes";

const TILE_COLOURS = {
  button: "bg-type-button-bg text-type-button-fg",
  checkbox: "bg-type-checkbox-bg text-type-checkbox-fg",
  reorder: "bg-type-reorder-bg text-type-reorder-fg",
  range: "bg-type-range-bg text-type-range-fg",
  typeanswer: "bg-type-typeanswer-bg text-type-typeanswer-fg",
  "info-slide": "bg-type-info-bg text-type-info-fg",
} as const;

type QuestionTypePickerProps = { labelId: string; value: QuestionType; onChange: (type: QuestionType) => void; types?: readonly QuestionType[] };

/** Tiles for choosing the question type. */
export function QuestionTypePicker({ labelId, value, onChange, types = QUESTION_TYPES }: Readonly<QuestionTypePickerProps>) {
  return (
    <div className="grid gap-2">
      <span id={labelId} className="text-sm font-bold">
        Question type
      </span>
      <ToggleGroup
        aria-labelledby={labelId}
        value={[value]}
        onValueChange={(values: string[]) => {
          const type = values.at(-1) as QuestionType | undefined;
          if (type) onChange(type);
        }}
        className="grid w-full grid-cols-2 gap-1.5 min-[521px]:grid-cols-3"
      >
        {types.map((type) => {
          const { label, hint, chip } = QUESTION_TYPE_INFO[type];
          const Icon = QUESTION_TYPE_TILE_ICONS[type];
          return (
            <ToggleGroupItem key={type} value={type} variant="tile" size="sm" title={hint} className="py-1.5 text-[0.9rem]">
              <span className={cn("grid size-8 shrink-0 place-items-center rounded-sm", TILE_COLOURS[chip])}>
                <Icon aria-hidden className="size-5" />
              </span>
              {label}
            </ToggleGroupItem>
          );
        })}
      </ToggleGroup>
    </div>
  );
}
