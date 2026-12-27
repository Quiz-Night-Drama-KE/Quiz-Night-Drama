import {
  ArrowUpDownIcon,
  ListChecksIcon,
  type AppIcon,
  MousePointerClickIcon,
  MusicIcon,
  RulerIcon,
  TextCursorInputIcon,
  TrueFalseIcon,
} from "@/components/icons";
import { Chip } from "@/components/ui/feedback/badge";
import { type QuestionKind } from "@/lib/questions/kinds";
import type { QuestionType } from "@/lib/questions/types";

export const QUESTION_TYPE_INFO: Record<QuestionKind, { label: string; hint: string; icon: AppIcon; chip: "button" | "checkbox" | "reorder" | "range" | "typeanswer" | "music" }> = {
  button: { label: "Button", hint: "Pick the 1 correct answer from 4 buttons", icon: MousePointerClickIcon, chip: "button" },
  checkbox: { label: "Checkbox", hint: "Tick every correct answer: 1 or more of 4", icon: ListChecksIcon, chip: "checkbox" },
  reorder: { label: "Reorder", hint: "Put 2 to 4 items in the right order", icon: ArrowUpDownIcon, chip: "reorder" },
  range: { label: "Range", hint: "Type a number; anything in your range is right", icon: RulerIcon, chip: "range" },
  typeanswer: { label: "Type answer", hint: "Type it; several answers can be accepted", icon: TextCursorInputIcon, chip: "typeanswer" },
  music: { label: "Music", hint: "Play a YouTube clip; teams name the song, the artist or both", icon: MusicIcon, chip: "music" },
  truefalse: { label: "True or false", hint: "Teams pick True or False; you say which is right", icon: TrueFalseIcon, chip: "button" },
};

/** The type's chip; pass `kind` (from kindOfQuestion) to show "True or false" for what it really is. */
export function QuestionTypeChip({ type, kind }: Readonly<{ type: QuestionType; kind?: QuestionKind }>) {
  const { label, icon: Icon, chip } = QUESTION_TYPE_INFO[kind ?? type];
  return (
    <Chip variant={chip}>
      <Icon aria-hidden />
      {label}
    </Chip>
  );
}
