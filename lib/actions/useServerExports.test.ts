import { readFileSync, readdirSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import { describe, expect, it } from "vitest";

const ROOT = join(__dirname, "..", "..");
const SOURCE_DIRS = ["features", "app", "components", "lib"];

function sourceFiles(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    if (name === "node_modules" || name === ".next") return [];
    if (statSync(path).isDirectory()) return sourceFiles(path);
    const isSource = /\.(ts|tsx)$/.test(name) && !/\.test\.(ts|tsx)$/.test(name);
    return isSource ? [path] : [];
  });
}

/**
 * Next.js refuses to build a "use server" file that exports anything but async functions
 * (re-exports included), and only the build checks it. Types are fine: they vanish on compile.
 */
const FORBIDDEN_EXPORT = /^export\s+(?!async\s+function\b|type\b|interface\b)(\{|\*|const\b|let\b|var\b|function\b|class\b|default\b)/m;

describe('"use server" files', () => {
  const serverFiles = SOURCE_DIRS.flatMap((dir) => sourceFiles(join(ROOT, dir))).filter((path) =>
    /^\s*["']use server["']/.test(readFileSync(path, "utf8")),
  );

  it("finds the server action files", () => {
    expect(serverFiles.length).toBeGreaterThan(0);
  });

  it.each(serverFiles.map((path) => [relative(ROOT, path), path]))("%s exports only async functions", (_name, path) => {
    const offending = readFileSync(path, "utf8")
      .split("\n")
      .filter((line) => FORBIDDEN_EXPORT.test(line));
    expect(offending, "Move these to a file without \"use server\" (or import the source file directly)").toEqual([]);
  });
});
