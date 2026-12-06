"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import {
  ChevronDownIcon,
  DownloadIcon,
  InfoIcon,
  LoaderCircleIcon,
  Trash2Icon,
  XIcon,
} from "@/components/icons";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import {
  Popover,
  PopoverContent,
  PopoverDescription,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { deleteNights } from "./actions";
import { exportNightResults } from "./exportActions";
import { type ExportFormat, saveResults } from "./exportFiles";
import { cn } from "@/lib/utils";

/** The most nights one export takes; the server action checks the same limit. */
export const MAX_EXPORT_NIGHTS = 50;

type NightExportBarProps = {
  /** Nights matching the search and filters, on every page: what "Select all" ticks. */
  selectableIds: string[];
  selectedIds: string[];
  /** The ticked nights that are past, and so have results to export. */
  exportableIds: string[];
  onSelectAll: (selected: boolean) => void;
  onClear: () => void;
};

/** What exporting covers, behind an info icon so the bar stays one line. */
function ExportInfo() {
  return (
    <Popover>
      <PopoverTrigger
        render={
          <Button
            variant="ghost"
            size="icon-sm"
            aria-label="About exporting results"
          />
        }
      >
        <InfoIcon aria-hidden className="text-ink-600" />
      </PopoverTrigger>
      <PopoverContent align="start" className="w-72">
        <PopoverDescription className="grid gap-2 text-ink-900">
          <span>Only past nights have results to export.</span>
          <span>
            Excel puts each night on its own sheet. CSV saves one file per
            night, so your browser may ask to allow several downloads.
          </span>
        </PopoverDescription>
      </PopoverContent>
    </Popover>
  );
}

/**
 * The header of the nights list, like the Questions list's: "Select all" ticks every past night that matches
 * (on every page), then, once one is ticked, how many are chosen with Export (Excel or CSV) and Clear.
 */
export function NightExportBar({
  selectableIds,
  selectedIds,
  exportableIds,
  onSelectAll,
  onClear,
}: Readonly<NightExportBarProps>) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const router = useRouter();
  const count = selectedIds.length;
  const exportCount = exportableIds.length;
  const shownSelected = selectableIds.filter((nightId) =>
    selectedIds.includes(nightId),
  ).length;
  const allShown =
    selectableIds.length > 0 && shownSelected === selectableIds.length;
  const tooMany = exportCount > MAX_EXPORT_NIGHTS;

  async function exportAs(format: ExportFormat) {
    setBusy(true);
    setError("");
    try {
      const result = await exportNightResults(exportableIds);
      if (result.error || !result.sheets)
        setError(
          result.error ?? "The results couldn’t be exported. Try again.",
        );
      else await saveResults(result.sheets, format);
    } catch {
      setError("The results couldn’t be exported. Try again.");
    } finally {
      setBusy(false);
    }
  }

  const problem = tooMany
    ? `Export up to ${MAX_EXPORT_NIGHTS} nights at a time. Untick ${exportCount - MAX_EXPORT_NIGHTS} to continue.`
    : error;
  return (
    <div className="grid border-b border-ink-200 bg-ink-50">
      <div className="flex min-h-12 flex-wrap items-center justify-between gap-x-4 gap-y-2 px-3 py-2 min-[860px]:px-4">
        <div className="flex items-center gap-1.5">
          <label
            className={cn(
              "flex items-center gap-2.5 text-sm font-medium",
              selectableIds.length ? "cursor-pointer" : "text-ink-600",
            )}
            aria-live="polite"
          >
            <Checkbox
              aria-label="Select all nights"
              checked={allShown}
              indeterminate={shownSelected > 0 && !allShown}
              disabled={!selectableIds.length}
              onCheckedChange={(checked) => onSelectAll(checked)}
            />
            {count
              ? `${count} selected`
              : selectableIds.length
                ? `Select all (${selectableIds.length})`
                : "No nights to select"}
          </label>
          <ExportInfo />
        </div>
        {count > 0 && (
          <div className="flex items-center gap-2">
            <DropdownMenu>
              <DropdownMenuTrigger
                render={<Button size="sm" variant="outline" title={exportCount ? undefined : "Only past nights have results to export."} />}
                disabled={busy || tooMany || !exportCount}
              >
                {busy ? (
                  <LoaderCircleIcon aria-hidden className="animate-spin" />
                ) : (
                  <DownloadIcon aria-hidden />
                )}
                {busy ? "Exporting" : "Export"}
                <ChevronDownIcon aria-hidden />
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-60">
                <DropdownMenuItem
                  onClick={() => exportAs("xlsx")}
                  className="min-h-10 pointer-coarse:min-h-11"
                >
                  Export as Excel
                </DropdownMenuItem>
                <DropdownMenuItem
                  onClick={() => exportAs("csv")}
                  className="min-h-10 pointer-coarse:min-h-11"
                >
                  Export as CSV
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
            <ConfirmDialog
              trigger={
                <Button size="sm" variant="destructive" disabled={busy}>
                  <Trash2Icon aria-hidden />
                  Delete
                </Button>
              }
              title={`Delete ${count} night${count === 1 ? "" : "s"}?`}
              description="This removes the nights with their rounds, questions and results. You can’t undo this."
              confirmLabel={`Delete ${count} night${count === 1 ? "" : "s"}`}
              onConfirm={async () => {
                const result = await deleteNights(selectedIds);
                if (!result.error) {
                  onClear();
                  router.refresh();
                }
                return result;
              }}
            />
            <Button size="sm" variant="ghost" onClick={onClear} disabled={busy}>
              <XIcon aria-hidden />
              Clear
            </Button>
          </div>
        )}
      </div>
      {problem && (
        <p
          role="alert"
          className="px-3 pb-2 text-sm text-danger min-[860px]:px-4"
        >
          {problem}
        </p>
      )}
    </div>
  );
}
