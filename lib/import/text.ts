import { toIsoDate } from "@/lib/nights/dates";

export function cleanText(value: unknown): string {
  return String(value ?? "")
    .replace(/\s+/g, " ")
    .replace(/ ([?.,!:;])/g, "$1")
    .trim();
}

export function cellToIsoDate(value: unknown): string {
  const text = String(value ?? "").trim();
  if (!text) return "";
  if (/^\d{4}-\d{2}-\d{2}/.test(text)) return text.slice(0, 10);
  const date = new Date(text);
  return Number.isNaN(date.getTime()) ? "" : toIsoDate(date);
}
