"use client";

import {
  CalendarIcon,
  CheckCheckIcon,
  CheckIcon,
  ChevronDownIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  CircleXIcon,
  FileSpreadsheetIcon,
  LoaderCircleIcon,
  ShieldCheckIcon,
  UploadIcon,
  UploadTileIcon,
  XIcon,
} from "@/components/icons";
import { useId, useMemo, useState, useTransition } from "react";
import { Chip } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogClose, DialogContent, DialogFooter, DialogTitle } from "@/components/ui/dialog";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { DatePicker } from "@/components/ui/date-picker";
import { Input } from "@/components/ui/input";
import { Progress } from "@/components/ui/progress";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { FormMessage } from "@/features/auth/FormMessage";
import { QuestionTypeChip } from "@/features/questions/questionTypes";
import {
  candidatesFromMyQuiz,
  candidatesFromTable,
  classifyCandidates,
  completeQuestion,
  defaultQuizTitle,
  type ImportItem,
  mostCommonDate,
} from "@/lib/import/items";
import { parseMyQuizExport } from "@/lib/import/my-quiz";
import { fileProblem, type Sheet } from "@/lib/import/spreadsheet";
import { type ColumnMap, findHeaderRow, guessColumnMap, IMPORT_FIELDS } from "@/lib/import/table";
import type { QuestionDraft } from "@/lib/questions/types";
import { findQuestionProblem } from "@/lib/questions/validate";
import { cn } from "@/lib/utils";
import { draftFromSpec } from "@/lib/ai/questionSpec";
import { importQuiz, listLibraryQuestionTexts, type MissingAnswer, suggestMissingAnswers } from "./actions";
import { AnswerEditor } from "./AnswerEditor";
import { parseFile } from "./parseFile";
import { Notice } from "@/components/ui/notice";

type Decision = "approve" | "reject";

type Upload = { state: "idle" } | { state: "reading"; fileName: string } | { state: "error"; message: string };

type Review = {
  fileName: string;
  sheets: Sheet[];
  sheetIndex: number;
  library: string[];
  /** Column choices for a plain table; MyQuiz exports don't need them. */
  map: ColumnMap;
  title: string;
  isTitleTouched: boolean;
  date: string;
  decisions: Record<number, Decision>;
  edits: Record<number, QuestionDraft>;
  /** Items whose answer AI filled in, so the host knows to check them. */
  aiFilled: Record<number, true>;
  current: number;
};

/** What a sheet holds: a MyQuiz export, or a table with a header row. */
function readSheet(sheet: Sheet) {
  const myQuiz = parseMyQuizExport(sheet.rows);
  if (myQuiz) return { kind: "myquiz" as const, myQuiz };
  const headerIndex = findHeaderRow(sheet.rows);
  return { kind: "table" as const, headers: sheet.rows[headerIndex] ?? [], rows: sheet.rows.slice(headerIndex + 1) };
}

function startReview(fileName: string, sheets: Sheet[], sheetIndex: number, library: string[]): Review {
  const sheet = readSheet(sheets[sheetIndex]);
  const map = sheet.kind === "table" ? guessColumnMap(sheet.headers) : guessColumnMap([]);
  const date = sheet.kind === "myquiz" ? sheet.myQuiz.date : mostCommonDate(sheet.rows, map);
  return { fileName, sheets, sheetIndex, library, map, title: defaultQuizTitle(date), isTitleTouched: false, date, decisions: {}, edits: {}, aiFilled: {}, current: 0 };
}

/** Items with the host's answer edits applied. A missing answer that's been added moves to review. */
function effectiveItems(review: Review): ImportItem[] {
  const sheet = readSheet(review.sheets[review.sheetIndex]);
  const candidates = sheet.kind === "myquiz" ? candidatesFromMyQuiz(sheet.myQuiz) : candidatesFromTable(sheet.rows, review.map);
  return classifyCandidates(candidates, review.library).map((item) => {
    const edit = review.edits[item.index];
    if (!edit) return item;
    const isNowComplete = !!completeQuestion(edit);
    if (item.status === "missing" && item.draft.text && isNowComplete) {
      return { ...item, draft: edit, status: "review", reason: "You added the answer." };
    }
    return { ...item, draft: edit };
  });
}

/** Ready items are approved and duplicate or missing ones rejected, unless the host decides otherwise. */
function decisionFor(item: ImportItem, decisions: Review["decisions"]): Decision | undefined {
  return decisions[item.index] ?? (item.status === "ready" ? "approve" : item.status === "review" ? undefined : "reject");
}

const STATUS_CHIP = {
  review: { label: "To review", variant: "warning" },
  duplicate: { label: "Likely duplicate", variant: "warning" },
  missing: { label: "Missing", variant: "destructive" },
} as const;

function Steps({ step }: { step: 1 | 2 }) {
  return (
    <ol aria-label="Import progress" className="flex items-center gap-2 text-[0.85rem] font-bold text-ink-600">
      {["Upload", "Approve questions"].map((label, index) => {
        const number = index + 1;
        const isCurrent = number === step;
        const isDone = number < step;
        return (
          <li key={label} aria-current={isCurrent ? "step" : undefined} className={cn("flex items-center gap-1.5", isCurrent && "text-indigo-700")}>
            {index > 0 && <span aria-hidden className="h-0.5 w-6 rounded-pill bg-ink-200" />}
            <span
              aria-hidden
              className={cn(
                "grid size-6 place-items-center rounded-full bg-ink-100 text-xs",
                isCurrent && "bg-indigo-700 text-white",
                isDone && "bg-mint-100 text-mint-700",
              )}
            >
              {isDone ? <CheckIcon className="size-3.5" /> : number}
            </span>
            {label}
          </li>
        );
      })}
    </ol>
  );
}

function UploadStep({ upload, onFile }: { upload: Upload; onFile: (file: File) => void }) {
  const [isDragging, setIsDragging] = useState(false);
  const isReading = upload.state === "reading";
  return (
    <>
      <div className="grid gap-2.5">
        <DialogTitle>Import past questions</DialogTitle>
        <Steps step={1} />
        <p className="text-ink-600">Bring in questions from earlier quiz nights. You’ll review everything before it’s saved.</p>
      </div>
      <label
        onDragEnter={(event) => {
          event.preventDefault();
          setIsDragging(true);
        }}
        onDragOver={(event) => event.preventDefault()}
        onDragLeave={(event) => {
          if (!event.currentTarget.contains(event.relatedTarget as Node)) setIsDragging(false);
        }}
        onDrop={(event) => {
          event.preventDefault();
          setIsDragging(false);
          const file = event.dataTransfer.files[0];
          if (file && !isReading) onFile(file);
        }}
        className={cn(
          "relative grid cursor-pointer justify-items-center gap-2.5 rounded-lg border-2 border-dashed border-indigo-200 bg-indigo-50 px-5 py-8 text-center transition-colors hover:border-indigo-700 has-[input:focus-visible]:border-solid has-[input:focus-visible]:border-indigo-700",
          isDragging && "border-solid border-indigo-700 bg-indigo-100",
          upload.state === "error" && "border-red-200 bg-red-50",
        )}
      >
        <input
          type="file"
          className="sr-only"
          accept=".csv,.xlsx,.xls,text/csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,application/vnd.ms-excel"
          disabled={isReading}
          aria-describedby="import-file-help"
          onChange={(event) => {
            const file = event.target.files?.[0];
            event.target.value = "";
            if (file) onFile(file);
          }}
        />
        <span
          aria-hidden
          className={cn(
            "grid size-14 place-items-center rounded-full border-2 border-indigo-200 bg-white text-indigo-700",
            upload.state === "error" && "border-red-200 text-red-700",
          )}
        >
          {isReading ? <LoaderCircleIcon className="size-6 animate-spin" /> : upload.state === "error" ? <CircleXIcon className="size-6" /> : <UploadTileIcon className="size-7" />}
        </span>
        {upload.state === "error" && (
          <span role="alert" className="font-bold text-red-700">
            {upload.message}
          </span>
        )}
        <span className="font-display text-lg font-extrabold" aria-live="polite">
          {isReading ? (
            `Reading ${upload.fileName}…`
          ) : (
            <>
              {upload.state === "error" ? "Drop another file, or " : "Drag your file here, or "}
              <u className="text-indigo-700 decoration-2 underline-offset-3">browse</u>
            </>
          )}
        </span>
        <span id="import-file-help" className="text-sm text-ink-600">
          {isReading ? "This only takes a moment." : "One spreadsheet, up to 10 MB: .csv, .xlsx or .xls"}
        </span>
        <span aria-hidden className="flex flex-wrap justify-center gap-1.5">
          {[".csv", ".xlsx", ".xls"].map((extension) => (
            <Chip key={extension} variant="outline">
              <FileSpreadsheetIcon />
              {extension}
            </Chip>
          ))}
        </span>
      </label>
      <p className="flex items-start gap-2 text-sm text-ink-600">
        <ShieldCheckIcon aria-hidden className="mt-0.5 size-4 shrink-0 text-mint-700" />
        Your file is read on this device. Player names and emails in exports are ignored and never saved.
      </p>
      <DialogFooter>
        <span />
        <DialogClose render={<Button variant="ghost" />}>Cancel</DialogClose>
      </DialogFooter>
    </>
  );
}

type ReviewStepProps = { review: Review; setReview: (update: (review: Review) => Review) => void; onRestart: () => void; onImported: () => void };

function ReviewStep({ review, setReview, onRestart, onImported }: ReviewStepProps) {
  const ids = useId();
  const [error, setError] = useState("");
  const [isPending, startTransition] = useTransition();
  const items = useMemo(() => effectiveItems(review), [review]);
  const sheet = readSheet(review.sheets[review.sheetIndex]);

  const counts = { ready: 0, review: 0, duplicate: 0, missing: 0 };
  items.forEach((item) => counts[item.status]++);
  const attention = items.filter((item) => item.status !== "ready");
  const undecided = attention.filter((item) => !decisionFor(item, review.decisions)).length;
  const decided = attention.length - undecided;
  const approved = items.filter((item) => decisionFor(item, review.decisions) === "approve");
  const position = Math.min(review.current, Math.max(0, attention.length - 1));
  const item = attention[position];
  const needsMapping = sheet.kind === "table" && (review.map.question === null || review.map.answer === null);

  const setDate = (date: string) =>
    setReview((current) => ({ ...current, date, title: current.isTitleTouched ? current.title : defaultQuizTitle(date) }));

  const decide = (target: ImportItem, decision: Decision) => {
    setError("");
    if (decision === "approve") {
      if (!target.draft.text) return setError("This row has no question, so it can’t be imported.");
      const problem = findQuestionProblem(target.draft);
      if (problem) return setError(problem);
    }
    setReview((current) => {
      const decisions = { ...current.decisions, [target.index]: decision };
      // Move on to the next question still to decide, wrapping around.
      const here = attention.findIndex((candidate) => candidate.index === target.index);
      const next = [...attention.slice(here + 1), ...attention.slice(0, here)].find((candidate) => !decisionFor(candidate, decisions));
      return { ...current, decisions, current: next ? attention.indexOf(next) : current.current };
    });
  };

  const [isFilling, setIsFilling] = useState(false);
  /** Approves every undecided question, the one on screen included, filling missing answers with AI first. */
  const approveRemaining = async () => {
    const toDecide = attention.filter((candidate) => !decisionFor(candidate, review.decisions));
    const needsAnswer = toDecide.filter((candidate) => candidate.draft.text && candidate.draft.type !== "info" && findQuestionProblem(candidate.draft));
    const filled: Record<number, QuestionDraft> = {};
    setError("");
    if (needsAnswer.length) {
      setIsFilling(true);
      const result = await suggestMissingAnswers(
        needsAnswer.slice(0, 30).map(({ draft }) => ({
          type: draft.type as MissingAnswer["type"],
          text: draft.text ?? "",
          ...(draft.options?.length ? { options: draft.options } : {}),
        })),
      );
      setIsFilling(false);
      if (result.error) setError(`${result.error} Questions that already had answers were still approved.`);
      result.answers?.forEach((spec, index) => {
        const candidate = needsAnswer[index];
        if (!spec || !candidate) return;
        const suggestion = draftFromSpec(spec);
        // Keep the file's own options and question; take only the answer from AI.
        filled[candidate.index] = { ...suggestion, text: candidate.draft.text, ...(candidate.draft.options?.length ? { options: candidate.draft.options } : {}) };
      });
    }
    const draftOf = (candidate: ImportItem) => filled[candidate.index] ?? candidate.draft;
    const approvable = toDecide.filter((candidate) => draftOf(candidate).text && !findQuestionProblem(draftOf(candidate)));
    const skipped = toDecide.length - approvable.length;
    setReview((current) => ({
      ...current,
      edits: { ...current.edits, ...filled },
      aiFilled: { ...current.aiFilled, ...Object.fromEntries(Object.keys(filled).map((index) => [index, true as const])) },
      decisions: { ...current.decisions, ...Object.fromEntries(approvable.map((candidate) => [candidate.index, "approve" as const])) },
    }));
    if (skipped) setError((previous) => previous || `${skipped} couldn’t be approved. Add their answers by hand.`);
  };

  const runImport = () =>
    startTransition(async () => {
      const questions = approved.flatMap((candidate) => {
        const question = completeQuestion(candidate.draft);
        return question ? [{ question, ...(candidate.stats ? { stats: candidate.stats } : {}) }] : [];
      });
      const result = await importQuiz({ title: review.title, date: review.date, questions });
      if (result.error) setError(result.error);
      else onImported();
    });

  const blocker = !review.date ? "Choose the date this quiz was played." : !review.title.trim() ? "Add a title for this quiz." : "";

  return (
    <>
      <div className="grid gap-2.5">
        <DialogTitle>Approve questions</DialogTitle>
        <Steps step={2} />
      </div>

      <section aria-label="Quiz" className="grid gap-3 rounded-lg border border-ink-200 bg-ink-50 p-4">
        <p className="flex items-center gap-2 font-display text-lg leading-tight font-extrabold">
          <CalendarIcon aria-hidden className="size-5 shrink-0 text-indigo-700" />
          {items.length} question{items.length === 1 ? "" : "s"}
          {review.date ? ` played on ${new Date(`${review.date}T12:00:00`).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })}` : ""}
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
        {sheet.kind === "table" && (
          <Collapsible defaultOpen={needsMapping} className="group rounded-md border border-ink-200 bg-white">
            <CollapsibleTrigger className="flex w-full cursor-pointer items-center justify-between rounded-md px-3.5 py-2.5 font-bold outline-none focus-visible:outline-2 focus-visible:outline-(--color-focus-ring)">
              Match your columns
              <ChevronDownIcon aria-hidden className="size-4 transition-transform group-data-open:rotate-180" />
            </CollapsibleTrigger>
            <CollapsibleContent className="grid gap-3 px-3.5 pb-3.5 min-[600px]:grid-cols-3">
              {IMPORT_FIELDS.map((field) => (
                <Field key={field.key}>
                  <FieldLabel htmlFor={`${ids}-map-${field.key}`}>
                    {field.label}
                    {field.isRequired && <span aria-hidden className="text-red-700"> *</span>}
                  </FieldLabel>
                  <Select
                    value={review.map[field.key] === null ? "none" : String(review.map[field.key])}
                    onValueChange={(value) =>
                      setReview((current) => ({
                        ...current,
                        map: { ...current.map, [field.key]: value === "none" || value === null ? null : Number(value) },
                        decisions: {},
                        edits: {},
                        current: 0,
                      }))
                    }
                  >
                    <SelectTrigger id={`${ids}-map-${field.key}`} size="sm">
                      <SelectValue>{(value: string) => (value === "none" ? "Not in file" : sheet.headers[Number(value)] || `Column ${Number(value) + 1}`)}</SelectValue>
                    </SelectTrigger>
                    <SelectContent alignItemWithTrigger={false}>
                      <SelectItem value="none">Not in file</SelectItem>
                      {sheet.headers.map((header, index) => (
                        <SelectItem key={index} value={String(index)}>
                          {header || `Column ${index + 1}`}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </Field>
              ))}
            </CollapsibleContent>
          </Collapsible>
        )}
      </section>

      <section aria-label="Questions" className="grid gap-3 border-t border-ink-200 pt-4">
        {attention.length && item ? (
          <>
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="grid gap-1.5">
                <h3 className="font-extrabold">
                  {decided} of {attention.length} decided
                </h3>
                <div className="flex flex-wrap gap-1.5">
                  {counts.ready > 0 && <Chip variant="success">{counts.ready} ready</Chip>}
                  {counts.review > 0 && <Chip variant="warning">{counts.review} to review</Chip>}
                  {counts.duplicate > 0 && (
                    <Chip variant="warning">
                      {counts.duplicate} likely duplicate{counts.duplicate === 1 ? "" : "s"}
                    </Chip>
                  )}
                  {counts.missing > 0 && <Chip variant="destructive">{counts.missing} missing</Chip>}
                </div>
              </div>
              {undecided > 0 && (
                <Button variant="link" size="sm" disabled={isFilling} onClick={() => void approveRemaining()}>
                  {isFilling ? <LoaderCircleIcon aria-hidden className="animate-spin" /> : <CheckCheckIcon aria-hidden />}
                  {isFilling ? "Filling in answers…" : "Approve all remaining"}
                </Button>
              )}
            </div>
            <Progress aria-label="Questions decided" value={decided} max={attention.length} className="[&_[data-slot=progress-indicator]]:bg-mint-400" />
            <nav aria-label="Jump to a question" className="flex flex-wrap gap-1.5">
              {attention.map((candidate, index) => {
                const decision = decisionFor(candidate, review.decisions);
                return (
                  <Button
                    key={candidate.index}
                    variant="ghost"
                    size="icon-sm"
                    aria-label={`Question ${index + 1}: ${decision === "approve" ? "approved" : decision === "reject" ? "rejected" : "to decide"}`}
                    aria-current={index === position ? "true" : undefined}
                    onClick={() => setReview((current) => ({ ...current, current: index }))}
                    className={cn(
                      "size-8 rounded-full border-2 border-ink-200 bg-white text-xs text-ink-600 hover:bg-ink-50",
                      decision === "approve" && "border-mint-400 bg-mint-100 text-mint-700",
                      decision === "reject" && "border-red-200 bg-red-50 text-red-700",
                      index === position && "border-indigo-700 shadow-[0_0_0_2px_var(--indigo-100)]",
                    )}
                  >
                    {index + 1}
                  </Button>
                );
              })}
            </nav>
            <ImportCard
              key={item.index}
              item={item}
              position={position}
              total={attention.length}
              decision={decisionFor(item, review.decisions)}
              onMove={(step) => setReview((current) => ({ ...current, current: position + step }))}
              isAiFilled={!!review.aiFilled[item.index]}
              onEdit={(draft) =>
                setReview((current) => {
                  // The host changed the answer, so it's theirs now, not AI's.
                  const aiFilled = { ...current.aiFilled };
                  delete aiFilled[item.index];
                  return { ...current, edits: { ...current.edits, [item.index]: draft }, aiFilled };
                })
              }
              onDecide={(decision) => decide(item, decision)}
            />
          </>
        ) : (
          <p className="rounded-md bg-success-bg px-3.5 py-2.5 text-success">
            {items.length ? `All ${counts.ready} questions are ready to import.` : "No questions were found in this sheet. Check the column matches above."}
          </p>
        )}
      </section>

      <FormMessage>{error}</FormMessage>

      <DialogFooter>
        <Button variant="outline" onClick={onRestart}>
          Choose another file
        </Button>
        <div className="flex flex-wrap items-center gap-3">
          {undecided > 0 && <span className="text-sm text-ink-600">{undecided} to decide</span>}
          <Button onClick={runImport} disabled={!approved.length || undecided > 0 || !!blocker || isPending} title={blocker || undefined}>
            {isPending ? "Importing…" : `Import ${approved.length} question${approved.length === 1 ? "" : "s"}`}
          </Button>
        </div>
      </DialogFooter>
    </>
  );
}

/** Has the question got a complete answer yet? */
function hasAnswer(draft: QuestionDraft): boolean {
  switch (draft.type) {
    case "button":
    case "typeanswer":
      return !!draft.answer?.trim();
    case "checkbox":
      return !!draft.answers?.length;
    case "range":
      return draft.value != null && draft.min != null && draft.max != null && draft.min < draft.max;
    case "reorder":
      return (draft.items?.length ?? 0) >= 2;
    case "info":
      return true;
  }
}

const ANSWER_INSTRUCTIONS: Record<QuestionDraft["type"], string> = {
  button: "Choose the correct answer from the list.",
  checkbox: "Tick every option that’s correct.",
  range: "Type the correct number and the range of answers you’ll accept, so near misses count.",
  typeanswer: "Type the correct answer.",
  reorder: "The items’ order in the file is the correct order.",
  info: "",
};

/** The answer in its own panel, with one clear instruction until it's set. */
function AnswerPanel({ id, draft, onChange }: { id: string; draft: QuestionDraft; onChange: (draft: QuestionDraft) => void }) {
  const isSet = hasAnswer(draft);
  return (
    <div
      className={cn("grid gap-2.5 rounded-md border-2 p-3", isSet ? "border-mint-400 bg-mint-50" : "border-indigo-200 bg-indigo-50")}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="flex items-center gap-1.5 font-bold">
          <span aria-hidden className={cn("inline-grid size-5 place-items-center rounded-full text-xs", isSet ? "bg-mint-700 text-white" : "bg-indigo-700 text-white")}>
            {isSet ? <CheckIcon className="size-3" /> : 1}
          </span>
          <label id={`${id}-label`} htmlFor={id}>
            Correct answer
          </label>
        </span>
        {isSet ? (
          <Chip variant="success">
            <CheckIcon aria-hidden />
            Answer set
          </Chip>
        ) : (
          <Chip variant="warning">Needs an answer</Chip>
        )}
      </div>
      <p className="text-sm text-ink-600">{ANSWER_INSTRUCTIONS[draft.type]}</p>
      <AnswerEditor id={id} draft={draft} onChange={onChange} />
    </div>
  );
}

type ImportCardProps = {
  item: ImportItem;
  position: number;
  total: number;
  decision: Decision | undefined;
  onMove: (step: number) => void;
  onEdit: (draft: QuestionDraft) => void;
  onDecide: (decision: Decision) => void;
  isAiFilled?: boolean;
};

function ImportCard({ item, position, total, decision, onMove, onEdit, onDecide, isAiFilled }: ImportCardProps) {
  const answerId = useId();
  const chip = item.status === "ready" ? null : STATUS_CHIP[item.status];
  const { draft } = item;
  return (
    <article
      aria-label={`Question ${position + 1} of ${total}`}
      className={cn(
        "grid gap-2.5 rounded-md border border-ink-200 bg-white px-4 py-4",
        decision === "approve" && "border-mint-400 bg-mint-50",
        decision === "reject" && "bg-ink-50",
      )}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1.5">
          {chip && <Chip variant={chip.variant}>{chip.label}</Chip>}
          <QuestionTypeChip type={draft.type} />
        </div>
        <div className="flex items-center gap-1">
          <span className="text-sm text-ink-600">
            Question {position + 1} of {total}
          </span>
          <Button variant="ghost" size="icon-sm" aria-label="Previous question" disabled={position === 0} onClick={() => onMove(-1)}>
            <ChevronLeftIcon aria-hidden />
          </Button>
          <Button variant="ghost" size="icon-sm" aria-label="Next question" disabled={position >= total - 1} onClick={() => onMove(1)}>
            <ChevronRightIcon aria-hidden />
          </Button>
        </div>
      </div>
      <p className={cn("text-lg font-bold", decision === "reject" && "opacity-60")}>{draft.text || "(no question text)"}</p>
      {item.reason && decision !== "approve" && (
        <Notice tone="warning" title="Needs a look">
          {item.reason}
        </Notice>
      )}
      {isAiFilled && (
        <Notice tone="info" title="Answer filled in by AI">
          Check it’s right before you import. Change it below if it isn’t.
        </Notice>
      )}
      {draft.text && draft.type !== "info" && (
        <AnswerPanel id={answerId} draft={draft} onChange={onEdit} />
      )}
      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-ink-200 pt-3">
        <p className="text-sm font-bold text-ink-600">
          <span aria-hidden className="mr-1.5 inline-grid size-5 place-items-center rounded-full bg-ink-100 text-xs text-ink-900">
            {draft.text && draft.type !== "info" ? 2 : 1}
          </span>
          Keep this question?
        </p>
        <div role="group" aria-label="Decision" className="flex flex-wrap gap-2">
          <Button variant="outline" size="sm" aria-pressed={decision === "reject"} onClick={() => onDecide("reject")} className="aria-pressed:bg-red-50 aria-pressed:text-red-700">
            <XIcon aria-hidden />
            {decision === "reject" ? "Rejected" : "Reject"}
          </Button>
          <Button size="sm" aria-pressed={decision === "approve"} onClick={() => onDecide("approve")}>
            <CheckIcon aria-hidden />
            {decision === "approve" ? "Approved" : "Approve"}
          </Button>
        </div>
      </div>
    </article>
  );
}

/** Import past questions: upload a spreadsheet, approve what needs a look, and it becomes a past quiz. */
export function ImportDialog() {
  const [isOpen, setIsOpen] = useState(false);
  const [upload, setUpload] = useState<Upload>({ state: "idle" });
  const [review, setReview] = useState<Review | null>(null);

  const restart = () => {
    setUpload({ state: "idle" });
    setReview(null);
  };

  const readFile = async (file: File) => {
    const problem = fileProblem(file);
    if (problem) return setUpload({ state: "error", message: problem });
    setUpload({ state: "reading", fileName: file.name });
    try {
      const [sheets, library] = await Promise.all([parseFile(file), listLibraryQuestionTexts()]);
      setReview(startReview(file.name, sheets, 0, library));
    } catch (error) {
      setUpload({ state: "error", message: error instanceof Error ? error.message : "That file couldn’t be read." });
    }
  };

  return (
    <>
      <Button
        onClick={() => {
          restart();
          setIsOpen(true);
        }}
      >
        <UploadIcon aria-hidden />
        Import past questions
      </Button>
      <Dialog open={isOpen} onOpenChange={setIsOpen}>
        <DialogContent>
          {review ? (
            <ReviewStep
              review={review}
              setReview={(update) => setReview((current) => (current ? update(current) : current))}
              onRestart={restart}
              onImported={() => setIsOpen(false)}
            />
          ) : (
            <UploadStep upload={upload} onFile={readFile} />
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}
