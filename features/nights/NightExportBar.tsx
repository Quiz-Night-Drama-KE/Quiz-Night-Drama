"use client";

import { useState } from "react";
import { ChevronDownIcon, FileSpreadsheetIcon, LoaderCircleIcon, XIcon } from "@/components/icons";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { exportNightResults } from "./exportActions";
import { type ExportFormat, saveResults } from "./exportFiles";

/** The most nights one export takes; the server action checks the same limit. */
export const MAX_EXPORT_NIGHTS = 50;

type NightExportBarProps = {
  /** Past nights in the current filter and search: what "Select all" ticks. */
  selectableIds: string[];
  selectedIds: string[];
  onSelectAll: (selected: boolean) => void;
  onClear: () => void;
};

/**
 * Above the nights: "Select all" for the past nights shown, then, once one is ticked, how many are
 * chosen with Export (Excel or CSV) and Clear.
 */
export function NightExportBar({ selectableIds, selectedIds, onSelectAll, onClear }: Readonly<NightExportBarProps>) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const count = selectedIds.length;
  const shownSelected = selectableIds.filter((nightId) => selectedIds.includes(nightId)).length;
  const allShown = selectableIds.length > 0 && shownSelected === selectableIds.length;
  const tooMany = count > MAX_EXPORT_NIGHTS;

  async function exportAs(format: ExportFormat) {
    setBusy(true);
    setError("");
    try {
      const result = await exportNightResults(selectedIds);
      if (result.error || !result.sheets) setError(result.error ?? "The results couldn’t be exported. Try again.");
      else await saveResults(result.sheets, format);
    } catch {
      setError("The results couldn’t be exported. Try again.");
    } finally {
      setBusy(false);
    }
  }

  if (!selectableIds.length && !count) return null;
  return (
    <div className="grid gap-2">
      <div className="flex min-h-11 flex-wrap items-center gap-x-4 gap-y-2 rounded-lg border border-ink-200 bg-white px-4 py-2">
        {selectableIds.length > 0 && (
          <label className="flex cursor-pointer items-center gap-2.5 text-sm font-bold">
            <Checkbox checked={allShown} indeterminate={shownSelected > 0 && !allShown} onCheckedChange={(checked) => onSelectAll(checked)} />
            Select all past nights ({selectableIds.length})
          </label>
        )}
        {count > 0 && (
          <div className="ml-auto flex flex-wrap items-center gap-2 max-[640px]:ml-0 max-[640px]:w-full">
            <span aria-live="polite" className="mr-1 text-sm font-bold text-ink-900 tabular-nums">
              {count} selected
            </span>
            <DropdownMenu>
              <DropdownMenuTrigger render={<Button size="sm" />} disabled={busy || tooMany}>
                {busy ? <LoaderCircleIcon aria-hidden className="animate-spin" /> : <FileSpreadsheetIcon aria-hidden />}
                {busy ? "Exporting" : "Export"}
                <ChevronDownIcon aria-hidden />
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-60">
                <DropdownMenuItem onClick={() => exportAs("xlsx")} className="min-h-10 pointer-coarse:min-h-11">
                  Export as Excel (.xlsx)
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => exportAs("csv")} className="min-h-10 pointer-coarse:min-h-11">
                  Export as CSV
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
            <Button size="sm" variant="outline" onClick={onClear} disabled={busy}>
              <XIcon aria-hidden />
              Clear
            </Button>
          </div>
        )}
      </div>
      {tooMany ? (
        <p role="alert" className="text-sm text-danger">
          Export up to {MAX_EXPORT_NIGHTS} nights at a time. Untick {count - MAX_EXPORT_NIGHTS} to continue.
        </p>
      ) : error ? (
        <p role="alert" className="text-sm text-danger">
          {error}
        </p>
      ) : count > 1 ? (
        <p className="text-sm text-ink-600">Excel puts each night on its own sheet. CSV saves one file per night, so your browser may ask to allow several downloads.</p>
      ) : (
        <p className="text-sm text-ink-600">Only past nights have results to export.</p>
      )}
    </div>
  );
}
