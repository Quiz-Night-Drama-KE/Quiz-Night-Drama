import { DropdownMenuItem } from "@/components/ui/popovers/dropdown-menu";
import type { ExportFormat } from "./exportFiles";

/** The export choices, worded the same in the Nights bar and a night's page. */
export const EXPORT_CHOICES: { format: ExportFormat; label: string }[] = [
  { format: "xlsx", label: "Excel (all sheets)" },
  { format: "csv", label: "CSV (MyQuiz layout)" },
  { format: "csvStandings", label: "CSV (standings by round)" },
];

/** The export formats as dropdown items, worded the same on the Nights list and a night's page. */
export function ExportChoices({ onChoose }: Readonly<{ onChoose: (format: ExportFormat) => void }>) {
  return EXPORT_CHOICES.map(({ format, label }) => (
    <DropdownMenuItem key={format} onClick={() => onChoose(format)} className="min-h-10 pointer-coarse:min-h-11">
      {label}
    </DropdownMenuItem>
  ));
}
