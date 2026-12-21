"use client";

import { LoaderCircleIcon, SparklesIcon, WarningIcon } from "@/components/icons";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/inputs/input";
import type { FieldTask } from "@/lib/ai/prompts";
import type { QuestionDraft } from "@/lib/questions/draft";
import type { AttentionField } from "@/lib/questions/convert";
import { cn } from "@/lib/utils";
import type { AttentionMap } from "./useConvertibleDraft";

/** Each part keeps its colour as a small dot by its label: indigo question, green correct, red wrong, cyan other accepted answers. */
/** The coloured boundary each part had originally, kept as a thin outline around the plain-label layout. */
const BORDERS = {
  question: "border-indigo-200",
  correct: "border-mint-400",
  wrong: "border-danger/30",
  accepted: "border-cyan-200",
  mixed: "border-ink-200",
} as const;

const DOTS = {
  question: "bg-indigo-700",
  correct: "bg-success",
  wrong: "bg-danger",
  accepted: "bg-cyan-700",
  mixed: "bg-ink-400",
} as const;

export type AiHelp = { onGenerate: () => void; isBusy: boolean; isDisabled: boolean };

/** What every type's answer fields get from the editor form. */
export type DraftFieldsProps = {
  ids: string;
  draft: QuestionDraft;
  update: (change: Partial<QuestionDraft>) => void;
  aiFor: (task: FieldTask) => AiHelp | undefined;
  /** Parts that need a look after the type changed. */
  attention?: AttentionMap;
};

/** The note shown above a part that needs a look, in words, with the id its inputs point to. */
export type PartAttention = { id: string; message: string };

export const attentionFor = (ids: string, attention: AttentionMap | undefined, field: AttentionField): PartAttention | undefined => {
  const message = attention?.[field];
  return message ? { id: `${ids}-attention-${field}`, message } : undefined;
};

/** aria-invalid and aria-describedby for an input in a part that needs a look (empty when it doesn't). */
export const attentionInputProps = (flag: PartAttention | undefined, isFlagged = true) =>
  flag && isFlagged ? { "aria-invalid": true as const, "aria-describedby": flag.id } : {};

/** Inputs to flag: the empty ones when some are empty, otherwise all of them. */
export const flaggedAt = (values: readonly string[], index: number): boolean => !values.some((value) => !value.trim()) || !values[index].trim();

/** Replaces one entry of a fixed-length list, keeping its tuple type. */
export function replaceAt<T extends readonly unknown[]>(list: T, index: number, value: T[number]): T {
  return list.map((item, at) => (at === index ? value : item)) as unknown as T;
}

type DraftInputProps = Omit<React.ComponentProps<typeof Input>, "onChange"> & { onValueChange: (value: string) => void };

/** A text input that reports its new value rather than the change event. */
export function DraftInput({ onValueChange, ...props }: Readonly<DraftInputProps>) {
  return <Input {...props} onChange={(event) => onValueChange(event.target.value)} />;
}

type PartProps = { tone: keyof typeof DOTS; label: string; hint?: string; labelFor?: string; ai?: AiHelp; attention?: PartAttention; children: React.ReactNode };

/** One labelled part of the question: a plain label with its colour dot and a small sparkle for AI help. */
export function QuestionPart({ tone, label, hint, labelFor, ai, attention, children }: Readonly<PartProps>) {
  const Label = labelFor ? "label" : "span";
  return (
    <section className={cn("grid gap-1.5 rounded-md border bg-white px-3 pt-2 pb-3", BORDERS[tone])}>
      <header className="flex min-h-8 flex-wrap items-center justify-between gap-x-3">
        <span className="flex flex-wrap items-center gap-x-2 text-sm font-bold text-ink-900">
          <span aria-hidden className={cn("size-2 rounded-full", DOTS[tone])} />
          <Label htmlFor={labelFor}>{label}</Label>
          {hint && <small className="text-[0.8rem] font-normal text-ink-600">{hint}</small>}
        </span>
        {ai && (
          <Button
            variant="ghost"
            size="icon-sm"
            disabled={ai.isDisabled}
            onClick={ai.onGenerate}
            aria-label={`Generate ${label.toLowerCase()} with AI`}
            title={`Suggest with AI`}
            className="text-magenta-700"
          >
            {ai.isBusy ? <LoaderCircleIcon aria-hidden className="animate-spin" /> : <SparklesIcon aria-hidden />}
          </Button>
        )}
      </header>
      {attention && (
        <p id={attention.id} className="flex items-start gap-1.5 text-sm font-bold text-ink-900">
          <WarningIcon aria-hidden className="mt-0.5 size-4 shrink-0 text-warning" />
          <span>Check this: {attention.message}</span>
        </p>
      )}
      {children}
    </section>
  );
}
