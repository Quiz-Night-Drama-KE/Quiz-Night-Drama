import { toIsoDate } from "@/lib/nights/dates";

/** Collapses spaces and removes stray spaces before punctuation ("Kenya ?" → "Kenya?"). */
export function cleanText(value: unknown): string {
  return String(value ?? "")
    .replace(/\s+/g, " ")
    .replace(/ ([?.,!:;])/g, "$1")
    .trim();
}

/** A date from a spreadsheet cell ("2020-04-18", "18 Apr 2020", an Excel date) as "YYYY-MM-DD", or "" if it isn't one. */
export function cellToIsoDate(value: unknown): string {
  const text = String(value ?? "").trim();
  if (!text) return "";
  if (/^\d{4}-\d{2}-\d{2}/.test(text)) return text.slice(0, 10);
  const date = new Date(text);
  return Number.isNaN(date.getTime()) ? "" : toIsoDate(date);
}

export const formatDay = (dateIso: string) =>
  new Date(`${dateIso}T12:00:00`).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
