"use client";

import { CheckIcon } from "@/components/icons";
import { Chip } from "@/components/ui/feedback/badge";
import { Checkbox } from "@/components/ui/inputs/checkbox";
import { ListPanel, ListPanelHeader } from "@/components/ui/layout/list-panel";
import { PaginationFor, usePagination } from "@/components/ui/navigation/pagination";
import { OutOfDateChip } from "../library/LibraryQuestionParts";
import { formatShortDate } from "@/lib/nights/title";
import type { BankItem } from "../types";

const DIFFICULTY_LABELS = {
  easy: "Easy",
  medium: "Medium",
  hard: "Hard",
} as const;

type BankResultsProps = {
  items: BankItem[];
  selected: string[];
  room: number;
  onToggle: (id: string) => void;
};

/** "Wed 21 Oct 2026, The Arc": when and where a past night was played. */
function nightLine(item: BankItem): string {
  return [
    item.fromDate ? formatShortDate(item.fromDate.slice(0, 10)) : "",
    item.fromVenue ?? "",
  ]
    .filter(Boolean)
    .join(", ");
}

/** This page's questions, grouped under the past night each came from, in order. */
function groupByNight(
  items: BankItem[],
): { nightId: string; title: string; line: string; items: BankItem[] }[] {
  const groups: {
    nightId: string;
    title: string;
    line: string;
    items: BankItem[];
  }[] = [];
  for (const item of items) {
    const group = groups.find((entry) => entry.nightId === item.nightId);
    if (group) group.items.push(item);
    else
      groups.push({
        nightId: item.nightId,
        title: item.fromTitle,
        line: nightLine(item),
        items: [item],
      });
  }
  return groups;
}

function ResultRow({
  item,
  isChosen,
  isLocked,
  onToggle,
}: Readonly<{
  item: BankItem;
  isChosen: boolean;
  isLocked: boolean;
  onToggle: () => void;
}>) {
  return (
    <li>
      <label className="flex min-h-11 cursor-pointer items-start gap-3 px-3 py-2.5 hover:bg-ink-50 has-disabled:cursor-not-allowed has-disabled:opacity-60">
        <Checkbox
          className="mt-0.5"
          checked={isChosen}
          disabled={isLocked}
          onCheckedChange={onToggle}
        />
        <span className="grid min-w-0 flex-1 gap-1">
          <span className="font-semibold">{item.text}</span>
          <span className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-ink-600">
            {/* The answer leads, as in the question library; chips go last. */}
            <span className="inline-flex min-w-0 items-center gap-1 font-medium text-ink-900">
              <CheckIcon aria-hidden className="size-4 shrink-0 text-success" />
              <span className="sr-only">Answer: </span>
              <span className="min-w-0">{item.answer}</span>
            </span>
            {item.difficulty && (
              <Chip>{DIFFICULTY_LABELS[item.difficulty]}</Chip>
            )}
            {item.outOfDate && <OutOfDateChip reason={`${item.outOfDate} It will wait for your review.`} />}
          </span>
        </span>
      </label>
    </li>
  );
}

/** Matching past questions under the night they came from, each with a checkbox. Once the round is full, the rest can't be ticked. */
export function BankResults({
  items,
  selected,
  room,
  onToggle,
}: Readonly<BankResultsProps>) {
  const isFull = selected.length >= room;
  const pager = usePagination(items);
  return (
    <div className="grid gap-3">
      {groupByNight(pager.pageItems).map((group) => (
        <section
          key={group.nightId}
          aria-label={group.title}
        >
          <ListPanel
            label={group.title}
            header={
              <ListPanelHeader className="grid min-h-0 justify-normal gap-0.5">
                <h3 className="text-sm font-bold">{group.title}</h3>
                {group.line && <p className="text-xs text-ink-600">{group.line}</p>}
              </ListPanelHeader>
            }
          >
            {group.items.map((item) => {
              const isChosen = selected.includes(item.id);
              return (
                <ResultRow
                  key={item.id}
                  item={item}
                  isChosen={isChosen}
                  isLocked={!isChosen && isFull}
                  onToggle={() => onToggle(item.id)}
                />
              );
            })}
          </ListPanel>
        </section>
      ))}
      <PaginationFor pager={pager} label="past questions" />
    </div>
  );
}
