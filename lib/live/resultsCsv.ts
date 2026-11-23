import type { RoundResults, Standing } from "./scoring";

/** Quotes a CSV field when it has a comma, quote or line break, and guards against spreadsheet formulas. */
export function csvField(value: string | number): string {
  const text = String(value);
  const safe = typeof value === "string" && /^[=+\-@\t\r]/.test(text) ? `'${text}` : text;
  return /[",\r\n]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe;
}

/**
 * The night's final results as CSV: one row per team with rank, points, time on correct answers
 * in seconds, and a column for each marked round's score.
 */
export function resultsCsv(standings: Standing[], rounds: RoundResults[]): string {
  const header = ["Rank", "Team", "Points", "Time on correct answers (s)", ...rounds.map((round) => `Round ${round.roundNumber + 1}: ${round.topic}`)];
  const rows = standings.map((entry) => [
    entry.rank,
    entry.name,
    entry.score,
    (entry.timeMs / 1000).toFixed(1),
    ...rounds.map((round) => round.rows.find((row) => row.teamId === entry.teamId)?.roundScore ?? 0),
  ]);
  return [header, ...rows].map((row) => row.map(csvField).join(",")).join("\r\n") + "\r\n";
}

/** A file name safe on common systems, such as "Friday trivia results.csv". */
export function resultsFileName(title: string): string {
  const clean = title.replace(/[\\/:*?"<>|\u0000-\u001f]/g, " ").replace(/\s+/g, " ").trim();
  return `${clean || "Quiz night"} results.csv`;
}

/** Saves the CSV through the browser (with a byte-order mark so Excel reads accents correctly). */
export function downloadResultsCsv(title: string, standings: Standing[], rounds: RoundResults[]): void {
  const blob = new Blob(["﻿", resultsCsv(standings, rounds)], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = resultsFileName(title);
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}
