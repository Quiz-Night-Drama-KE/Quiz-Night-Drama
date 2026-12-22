"use client";

import { CheckIcon, TagIcon } from "@/components/icons";
import { Chip } from "@/components/ui/feedback/badge";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialogs/dialog";
import { Popover, PopoverContent, PopoverDescription, PopoverTitle, PopoverTrigger } from "@/components/ui/popovers/popover";
import { QUESTION_TYPE_INFO } from "@/features/questions/questionTypes";
import { formatShortDate } from "@/lib/nights/title";
import { DIFFICULTIES } from "../picker/BankFilters";
import type { LibraryItem } from "../types";

/** "4 answers, 62% correct" or "Not played yet". */
export function playedLine(item: Pick<LibraryItem, "timesPlayed" | "percentCorrect">): string {
  if (!item.timesPlayed) return "Not played yet";
  const percent = item.percentCorrect === null ? "" : `, ${item.percentCorrect}% correct`;
  return `${item.timesPlayed} answer${item.timesPlayed === 1 ? "" : "s"}${percent}`;
}

/** "Wed 21 Oct 2026, The Arc", or "Not recorded" when there's no date. */
export function lastUsedLine(item: Pick<LibraryItem, "lastUsedOn" | "lastUsedVenue">): string {
  if (!item.lastUsedOn) return "Not recorded";
  return [formatShortDate(item.lastUsedOn.slice(0, 10)), item.lastUsedVenue ?? ""].filter(Boolean).join(", ");
}

/** "Asked 3 times, 62% right", or "Not asked yet": what helps decide whether to reuse it. */
export function askedSummary(item: Pick<LibraryItem, "timesPlayed" | "percentCorrect">): string {
  if (!item.timesPlayed) return "Not asked yet";
  const times = item.timesPlayed === 1 ? "Asked once" : `Asked ${item.timesPlayed} times`;
  return item.percentCorrect === null ? times : `${times}, ${item.percentCorrect}% right`;
}

/** The quiet line under a question: its type (unless Button), topic, answer and play record, all one muted colour. */
export function QuestionMeta({ item }: Readonly<{ item: LibraryItem }>) {
  const { icon: TypeIcon, label: typeLabel } = QUESTION_TYPE_INFO[item.type];
  return (
    <>
      {/* Nearly every imported question is Button (four choices), so only the other types are named. */}
      {item.type !== "button" && (
        <span className="inline-flex items-center gap-1">
          <TypeIcon aria-hidden className="size-4 shrink-0" />
          {typeLabel}
        </span>
      )}
      <span className="inline-flex items-center gap-1">
        <TagIcon aria-hidden className="size-4 shrink-0" />
        {item.topic ?? "No topic"}
      </span>
      <span className="inline-flex min-w-0 items-center gap-1">
        <CheckIcon aria-hidden className="size-4 shrink-0" />
        <span className="sr-only">Answer: </span>
        <span className="truncate">{item.answer}</span>
      </span>
      <span className="tabular-nums">{askedSummary(item)}</span>
    </>
  );
}

/** The "May be out of date" chip; selecting it shows why (a popover, so it works by touch and keyboard too). */
export function OutOfDateChip({ reason }: Readonly<{ reason: string }>) {
  return (
    <Popover>
      <PopoverTrigger render={<button type="button" className="cursor-pointer rounded-pill outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-(--color-focus-ring)" />}>
        <Chip variant="warning">May be out of date</Chip>
      </PopoverTrigger>
      <PopoverContent align="start" className="w-72">
        <PopoverTitle>Why it may be out of date</PopoverTitle>
        <PopoverDescription className="text-ink-900">{reason}</PopoverDescription>
      </PopoverContent>
    </Popover>
  );
}

type DetailsProps = { item: LibraryItem; open: boolean; onOpenChange: (open: boolean) => void };

/** How a question has gone: how it was answered, when and where it was last used, and how hard it is. */
export function QuestionDetailsDialog({ item, open, onOpenChange }: Readonly<DetailsProps>) {
  const facts: [string, string][] = [
    ["Played", playedLine(item)],
    ["Last used", lastUsedLine(item)],
    ["Difficulty", item.difficulty ? DIFFICULTIES[item.difficulty] : DIFFICULTIES.unmeasured],
    ["From", item.fromTitle || "Untitled quiz"],
  ];
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <div className="grid gap-1">
          <DialogTitle>Question details</DialogTitle>
          <DialogDescription className="line-clamp-2 break-words">{item.text}</DialogDescription>
        </div>
        <dl className="grid gap-3">
          {facts.map(([label, value]) => (
            <div key={label} className="grid min-w-0 gap-0.5">
              <dt className="text-sm font-bold text-ink-600">{label}</dt>
              <dd className="min-w-0 break-words">{value}</dd>
            </div>
          ))}
        </dl>
      </DialogContent>
    </Dialog>
  );
}
