"use client";

import { CircleXIcon, FileSpreadsheetIcon, LoaderCircleIcon, ShieldCheckIcon, UploadTileIcon } from "@/components/icons";
import { useState } from "react";
import { Chip } from "@/components/ui/feedback/badge";
import { Button } from "@/components/ui/button";
import { DialogClose, DialogFooter, DialogTitle } from "@/components/ui/dialogs/dialog";
import { cn } from "@/lib/utils";
import type { Upload } from "../review";
import { Steps } from "./Steps";

const ACCEPT = ".csv,.xlsx,.xls,text/csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,application/vnd.ms-excel";

function UploadStateIcon({ upload }: Readonly<{ upload: Upload }>) {
  if (upload.state === "reading") return <LoaderCircleIcon className="size-6 animate-spin" />;
  if (upload.state === "error") return <CircleXIcon className="size-6" />;
  return <UploadTileIcon className="size-7" />;
}

function UploadPrompt({ upload }: Readonly<{ upload: Upload }>) {
  if (upload.state === "reading") return `Reading ${upload.fileName}…`;
  return (
    <>
      {/* Phones can't drag files, so touch screens just get "Choose a file". */}
      <span className="pointer-coarse:hidden">{upload.state === "error" ? "Drop another file, or " : "Drag your file here, or "}</span>
      <u className="text-indigo-700 decoration-2 underline-offset-3">
        <span className="pointer-coarse:hidden">browse</span>
        <span className="hidden pointer-coarse:inline">{upload.state === "error" ? "Choose another file" : "Choose a file"}</span>
      </u>
    </>
  );
}

/** Step 1: pick or drop a spreadsheet. */
export function UploadStep({ upload, onFile }: Readonly<{ upload: Upload; onFile: (file: File) => void }>) {
  const [isDragging, setIsDragging] = useState(false);
  const isReading = upload.state === "reading";
  const isError = upload.state === "error";
  return (
    <>
      <div className="grid gap-2.5">
        <DialogTitle>Import past quizzes</DialogTitle>
        <Steps step={1} />
        <p className="text-ink-600">Bring in questions from earlier quiz nights. You’ll review everything before it’s saved. Music questions need a YouTube link, so add those yourself.</p>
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
          isError && "border-danger/30 bg-danger-bg",
        )}
      >
        <input
          type="file"
          className="sr-only"
          accept={ACCEPT}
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
            isError && "border-danger/30 text-danger",
          )}
        >
          <UploadStateIcon upload={upload} />
        </span>
        {upload.state === "error" && (
          <span role="alert" className="font-bold text-danger">
            {upload.message}
          </span>
        )}
        <span className="font-display text-lg font-extrabold" aria-live="polite">
          <UploadPrompt upload={upload} />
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
        <ShieldCheckIcon aria-hidden className="mt-0.5 size-4 shrink-0 text-success" />
        Your file is read on this device. Player names and emails in exports are ignored and never saved.
      </p>
      <DialogFooter>
        <DialogClose render={<Button variant="outline" />}>Cancel</DialogClose>
      </DialogFooter>
    </>
  );
}
