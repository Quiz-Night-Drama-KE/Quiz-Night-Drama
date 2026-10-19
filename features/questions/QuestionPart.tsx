"use client";

import { LoaderCircleIcon, SparklesIcon } from "@/components/icons";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { FieldTask } from "@/lib/ai/prompts";
import type { QuestionDraft } from "@/lib/questions/draft";
import { cn } from "@/lib/utils";

/** Colour-coded parts: indigo question, green correct answer, red wrong answers, cyan other accepted answers. */
const TONES = {
  question: "border-indigo-200 [&>header]:bg-indigo-50 [&>header]:text-indigo-700",
  correct: "border-mint-400 [&>header]:bg-mint-100 [&>header]:text-mint-700",
  wrong: "border-red-200 [&>header]:bg-red-50 [&>header]:text-red-700",
  accepted: "border-cyan-200 [&>header]:bg-cyan-50 [&>header]:text-cyan-700",
  mixed: "border-ink-200 [&>header]:bg-ink-50 [&>header]:text-ink-900",
} as const;

export type AiHelp = { onGenerate: () => void; isBusy: boolean; isDisabled: boolean };

/** What every type's answer fields get from the editor form. */
export type DraftFieldsProps = {
  ids: string;
  draft: QuestionDraft;
  update: (change: Partial<QuestionDraft>) => void;
  aiFor: (task: FieldTask) => AiHelp | undefined;
};

/** Replaces one entry of a fixed-length list, keeping its tuple type. */
export function replaceAt<T extends readonly unknown[]>(list: T, index: number, value: T[number]): T {
  return list.map((item, at) => (at === index ? value : item)) as unknown as T;
}

type DraftInputProps = Omit<React.ComponentProps<typeof Input>, "onChange"> & { onValueChange: (value: string) => void };

/** A text input that reports its new value rather than the change event. */
export function DraftInput({ onValueChange, ...props }: Readonly<DraftInputProps>) {
  return <Input {...props} onChange={(event) => onValueChange(event.target.value)} />;
}

type PartProps = { tone: keyof typeof TONES; label: string; hint?: string; labelFor?: string; ai?: AiHelp; children: React.ReactNode };

/** One labelled, colour-coded part of the question, with an optional "Generate with AI" button. */
export function QuestionPart({ tone, label, hint, labelFor, ai, children }: Readonly<PartProps>) {
  const Label = labelFor ? "label" : "span";
  return (
    <section className={cn("overflow-hidden rounded-md border-2 bg-white", TONES[tone])}>
      <header className="flex flex-wrap items-center justify-between gap-x-3 px-3 py-1.5 text-[0.9rem] font-extrabold">
        <span className="flex flex-wrap items-baseline gap-x-2">
          <Label htmlFor={labelFor}>{label}</Label>
          {hint && <small className="text-[0.8rem] font-normal text-ink-600">{hint}</small>}
        </span>
        {ai && (
          <Button variant="link" size="sm" disabled={ai.isDisabled} onClick={ai.onGenerate} aria-label={`Generate ${label.toLowerCase()} with AI`}>
            {ai.isBusy ? <LoaderCircleIcon aria-hidden className="animate-spin" /> : <SparklesIcon aria-hidden />}
            {ai.isBusy ? "Writing…" : "Generate with AI"}
          </Button>
        )}
      </header>
      <div className="grid gap-2 px-3 pt-2.5 pb-3">{children}</div>
    </section>
  );
}
