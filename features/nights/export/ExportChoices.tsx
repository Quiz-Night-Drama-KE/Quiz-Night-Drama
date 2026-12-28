import { DropdownMenuItem } from "@/components/ui/popovers/dropdown-menu";
import type { ExportFormat } from "./exportFiles";

export const EXPORT_CHOICES: { format: ExportFormat; label: string }[] = [
  { format: "xlsx", label: "Excel" },
  { format: "csv", label: "CSV" },
];

export function ExportChoices({ onChoose }: Readonly<{ onChoose: (format: ExportFormat) => void }>) {
  return EXPORT_CHOICES.map(({ format, label }) => (
    <DropdownMenuItem key={format} onClick={() => onChoose(format)} className="min-h-10 pointer-coarse:min-h-11">
      {label}
    </DropdownMenuItem>
  ));
}
