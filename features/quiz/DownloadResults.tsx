"use client";

import { ChevronDownIcon, DownloadIcon, LoaderCircleIcon } from "@/components/icons";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuTrigger } from "@/components/ui/popovers/dropdown-menu";
import { ExportChoices } from "@/features/nights/export/ExportChoices";
import { useResultsExport } from "@/features/nights/export/useResultsExport";

/** Download this night's results as Excel or CSV; a night with no teams (an import) says so instead. */
export function DownloadResults({ nightId, hasTeamResults }: Readonly<{ nightId: string; hasTeamResults: boolean }>) {
  const { busy, error, exportAs } = useResultsExport([nightId]);
  if (!hasTeamResults) return <p className="text-sm text-ink-600">No team results to download.</p>;
  return (
    <div className="grid justify-items-end gap-1">
      <DropdownMenu>
        <DropdownMenuTrigger render={<Button size="sm" variant="outline" />} disabled={busy}>
          {busy ? <LoaderCircleIcon aria-hidden className="animate-spin" /> : <DownloadIcon aria-hidden />}
          {busy ? "Preparing" : "Download results"}
          <ChevronDownIcon aria-hidden />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-64">
          <ExportChoices onChoose={exportAs} />
        </DropdownMenuContent>
      </DropdownMenu>
      {error && (
        <p role="alert" className="text-sm text-danger">
          {error}
        </p>
      )}
    </div>
  );
}
