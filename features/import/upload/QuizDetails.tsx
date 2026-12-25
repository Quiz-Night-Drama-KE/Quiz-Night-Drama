"use client";

import { CalendarIcon } from "@/components/icons";
import { useId, useState } from "react";
import { DatePicker } from "@/components/ui/dates/date-picker";
import { FormField, TextField } from "@/components/ui/fields/form-fields";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select/select";
import { defaultQuizTitle } from "@/lib/import/items";
import { ColumnMapping } from "./ColumnMapping";
import { DiscardReviewDialog } from "../reviewStep/DiscardReviewDialog";
import { readSheet, type Review, reviewWorkCount, type SetReview, startReview } from "../review";
import { plural } from "@/lib/format/plural";
import { formatDay } from "@/lib/nights/dates";

type QuizDetailsProps = { review: Review; setReview: SetReview; questionCount: number };

/** The quiz being created: its title, date, sheet and (for tables) column matches. */
export function QuizDetails({ review, setReview, questionCount }: Readonly<QuizDetailsProps>) {
  const ids = useId();
  const sheet = readSheet(review.sheets[review.sheetIndex]);
  const playedOn = review.date ? ` played on ${formatDay(review.date)}` : "";

  const [pendingSheet, setPendingSheet] = useState<number | null>(null);
  const workCount = reviewWorkCount(review);
  const switchSheet = (index: number) => setReview((current) => startReview(current.fileName, current.sheets, index, current.library));
  /** Another sheet starts the review over, so ask first when there are decisions or edits to lose. */
  const chooseSheet = (index: number) => {
    if (index === review.sheetIndex) return;
    if (workCount) return setPendingSheet(index);
    switchSheet(index);
  };

  const setDate = (date: string) =>
    setReview((current) => ({ ...current, date, title: current.isTitleTouched ? current.title : defaultQuizTitle(date) }));

  return (
    <section aria-label="Quiz" className="grid gap-3 rounded-lg border border-ink-200 bg-ink-50 p-4">
      <p className="flex items-center gap-2 font-display text-lg leading-tight font-extrabold">
        <CalendarIcon aria-hidden className="size-5 shrink-0 text-indigo-700" />
        {plural(questionCount, "question")}
        {playedOn}
      </p>
      <div className="grid gap-3 min-[600px]:grid-cols-[2fr_1fr]">
        <TextField
          id={`${ids}-title`}
          label="Quiz title"
          value={review.title}
          onChange={(event) => setReview((current) => ({ ...current, title: event.target.value, isTitleTouched: true }))}
        />
        <FormField id={`${ids}-date`} label="Date played" error={review.date ? undefined : "The file doesn’t say when it was played. Choose the date."}>
          {(control) => (
            <DatePicker id={control.id} value={review.date} invalid={control["aria-invalid"]} describedBy={control["aria-describedby"]} onValueChange={setDate} placeholder="Choose the date played" />
          )}
        </FormField>
      </div>
      {review.sheets.length > 1 && (
        <FormField id={`${ids}-sheet`} label="Sheet">
          {(control) => (
            <Select
              value={String(review.sheetIndex)}
              onValueChange={(value) => chooseSheet(Number(value))}
            >
              <SelectTrigger id={control.id}>
                <SelectValue>{(value: string) => review.sheets[Number(value)]?.name}</SelectValue>
              </SelectTrigger>
              <SelectContent alignItemWithTrigger={false}>
                {review.sheets.map((option, index) => (
                  <SelectItem key={option.name} value={String(index)}>
                    {option.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}
        </FormField>
      )}
      <DiscardReviewDialog
        title={pendingSheet === null ? null : `Switch to the “${review.sheets[pendingSheet]?.name}” sheet?`}
        workCount={workCount}
        onCancel={() => setPendingSheet(null)}
        onConfirm={() => {
          if (pendingSheet !== null) switchSheet(pendingSheet);
          setPendingSheet(null);
        }}
      />
      {sheet.kind === "table" && <ColumnMapping idPrefix={ids} headers={sheet.headers} review={review} setReview={setReview} />}
    </section>
  );
}
