"use client";

import { CalendarIcon } from "@/components/icons";
import { useId } from "react";
import { DatePicker } from "@/components/ui/date-picker";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { defaultQuizTitle } from "@/lib/import/items";
import { ColumnMapping } from "./ColumnMapping";
import { formatPlayedDate, plural, readSheet, type Review, type SetReview, startReview } from "./review";

type QuizDetailsProps = { review: Review; setReview: SetReview; questionCount: number };

/** The quiz being created: its title, date, sheet and (for tables) column matches. */
export function QuizDetails({ review, setReview, questionCount }: Readonly<QuizDetailsProps>) {
  const ids = useId();
  const sheet = readSheet(review.sheets[review.sheetIndex]);
  const playedOn = review.date ? ` played on ${formatPlayedDate(review.date)}` : "";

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
        <Field>
          <FieldLabel htmlFor={`${ids}-title`}>Quiz title</FieldLabel>
          <Input
            id={`${ids}-title`}
            value={review.title}
            onChange={(event) => setReview((current) => ({ ...current, title: event.target.value, isTitleTouched: true }))}
          />
        </Field>
        <Field data-invalid={!review.date}>
          <FieldLabel htmlFor={`${ids}-date`}>Date played</FieldLabel>
          <DatePicker id={`${ids}-date`} value={review.date} invalid={!review.date} onValueChange={setDate} placeholder="Choose the date played" />
          {!review.date && <FieldError>The file doesn’t say when it was played. Choose the date.</FieldError>}
        </Field>
      </div>
      {review.sheets.length > 1 && (
        <Field>
          <FieldLabel htmlFor={`${ids}-sheet`}>Sheet</FieldLabel>
          <Select
            value={String(review.sheetIndex)}
            onValueChange={(value) => setReview((current) => startReview(current.fileName, current.sheets, Number(value), current.library))}
          >
            <SelectTrigger id={`${ids}-sheet`}>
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
        </Field>
      )}
      {sheet.kind === "table" && <ColumnMapping idPrefix={ids} headers={sheet.headers} review={review} setReview={setReview} />}
    </section>
  );
}
