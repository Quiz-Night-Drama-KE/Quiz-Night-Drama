"use client";

import { Chip } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { PaginationFor, usePagination } from "@/components/ui/pagination";
import { QuestionTypeChip } from "@/features/questions/questionTypes";
import { formatShortDate } from "@/lib/nights/title";
import type { BankItem } from "./types";

const DIFFICULTY_LABELS = { easy: "Easy", medium: "Medium", hard: "Hard" } as const;

type BankResultsProps = { items: BankItem[]; selected: string[]; room: number; onToggle: (id: string) => void };

/** Matching past questions, each with a checkbox. Once the round is full, the rest can't be ticked. */
export function BankResults({ items, selected, room, onToggle }: Readonly<BankResultsProps>) {
  const isFull = selected.length >= room;
  const pager = usePagination(items);
  return (
    <div className="grid gap-2">
      <ul aria-label="Past questions" className="divide-y divide-ink-100 rounded-md border border-ink-200">
        {pager.pageItems.map((item) => {
          const isChosen = selected.includes(item.id);
          return (
            <li key={item.id}>
              <label className="flex cursor-pointer items-start gap-3 px-3 py-2.5 hover:bg-ink-50 has-disabled:cursor-not-allowed has-disabled:opacity-60">
                <Checkbox className="mt-0.5" checked={isChosen} disabled={!isChosen && isFull} onCheckedChange={() => onToggle(item.id)} />
                <span className="grid min-w-0 flex-1 gap-1">
                  <span className="font-semibold">{item.text}</span>
                  <span className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-ink-600">
                    <QuestionTypeChip type={item.type} />
                    <span className="min-w-0">{item.answer}</span>
                    {item.difficulty && <Chip>{DIFFICULTY_LABELS[item.difficulty]}</Chip>}
                  </span>
                  <span className="text-xs text-ink-600">
                    From {item.fromTitle}
                    {item.lastUsedOn ? ` · last asked ${formatShortDate(item.lastUsedOn.slice(0, 10))}` : ""}
                  </span>
                </span>
              </label>
            </li>
          );
        })}
      </ul>
      <PaginationFor pager={pager} label="past questions" />
    </div>
  );
}
