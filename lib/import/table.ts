import { normalizeText } from "@/lib/questions/normalize";

export const IMPORT_FIELDS = [
  { key: "question", label: "Question", isRequired: true },
  { key: "answer", label: "Answer", isRequired: true },
  { key: "alternatives", label: "Other accepted answers", isRequired: false },
  { key: "options", label: "Options (separated by |)", isRequired: false },
  { key: "type", label: "Question type", isRequired: false },
  { key: "date_used", label: "Date used", isRequired: false },
] as const;

export type ImportField = (typeof IMPORT_FIELDS)[number]["key"];

export type ColumnMap = Record<ImportField, number | null>;

export function guessColumnMap(headers: string[]): ColumnMap {
  const normalized = headers.map(normalizeText);
  const find = (test: (header: string, index: number) => boolean) => {
    const index = normalized.findIndex(test);
    return index >= 0 ? index : null;
  };
  const alternatives = find((header) => /alt|accept/.test(header));
  return {
    question: find((header) => /question|^q$/.test(header)),
    alternatives,
    options: find((header) => /option|choice/.test(header)),
    answer: find((header, index) => /answer|^a$|correct/.test(header) && index !== alternatives),
    type: find((header) => /^type/.test(header)),
    date_used: find((header) => /date/.test(header)),
  };
}

export function findHeaderRow(rows: string[][]): number {
  for (let index = 0; index < Math.min(rows.length, 10); index++) {
    const map = guessColumnMap(rows[index]);
    if (map.question !== null && map.answer !== null) return index;
  }
  return 0;
}

export function splitList(value: string): string[] {
  return value
    .split(/[|;]/)
    .map((part) => part.trim())
    .filter(Boolean);
}
