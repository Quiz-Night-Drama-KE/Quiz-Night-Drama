// @vitest-environment node
import { existsSync, readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { candidatesFromQuizCom, classifyCandidates } from "./items";
import { parseQuizComExport } from "./quiz-com";
import { readSpreadsheet } from "./spreadsheet";

/** Sample Quiz.com exports for trying the import by hand; this keeps them importable. They're git-ignored, so skipped when absent. */
const dir = path.join(process.cwd(), "tests/fixtures/quiz-com");
const files = existsSync(dir) ? readdirSync(dir).filter((file) => file.endsWith(".csv")) : [];

function load(file: string) {
  const bytes = readFileSync(path.join(dir, file));
  const [sheet] = readSpreadsheet(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer, file);
  return parseQuizComExport(sheet.rows);
}

describe.skipIf(!files.length)("Quiz.com sample exports", () => {
  it("has ten files", () => {
    expect(files).toHaveLength(10);
  });

  it.each(files)("%s imports as a Quiz.com export with its date and questions", (file) => {
    const quiz = load(file);
    expect(quiz).not.toBeNull();
    expect(quiz!.date).toBe(/\d{4}-\d{2}-\d{2}/.exec(file)![0]);
    expect(quiz!.questions.length).toBeGreaterThanOrEqual(12);
    expect(quiz!.players).toBeGreaterThanOrEqual(5);
    for (const question of quiz!.questions) expect(question.options).toHaveLength(4);
    // No player names or emails ever come through.
    expect(JSON.stringify(quiz)).not.toMatch(/Wanjiku|Otieno|Roses|@/);
  });

  it("covers the cases the import has to handle", () => {
    const items = files.flatMap((file) => classifyCandidates(candidatesFromQuizCom(load(file)!), []));
    expect(items.some((item) => item.draft.type === "checkbox")).toBe(true);
    expect(items.some((item) => item.reason.startsWith("No player got this right"))).toBe(true);
    expect(items.some((item) => item.reason.startsWith("Time-sensitive"))).toBe(true);
    expect(items.filter((item) => item.status === "ready").length).toBeGreaterThan(80);
  });
});
