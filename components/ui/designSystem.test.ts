import { readFileSync, readdirSync, statSync } from "node:fs"
import { join, relative } from "node:path"
import { describe, expect, it } from "vitest"

const ROOT = join(__dirname, "..", "..")
const SOURCE_DIRS = ["features", "app", "components"]

function sourceFiles(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name)
    if (name === "node_modules" || name === ".next") return []
    if (statSync(path).isDirectory()) return sourceFiles(path)
    const isSource = /\.(ts|tsx)$/.test(name) && !/\.test\.(ts|tsx)$/.test(name)
    return isSource ? [path] : []
  })
}

type Rule = { name: string; message: string; pattern: RegExp }

/** Each pattern matches one design-system violation in a source file's text. */
const RULES: Rule[] = [
  {
    name: "secondary button",
    message: 'Button variant "secondary" is gone: use variant="outline".',
    pattern: /variant="secondary"/,
  },
  {
    name: "ghost or link Cancel/Close/Back",
    message: "Labelled Cancel, Close and Back buttons are outline, never ghost or link.",
    pattern: /<(?:Button|DialogClose|AlertDialog\.Close)\b[^>]*variant="(?:ghost|link)"[^>]*>\s*(?:Cancel|Close|Back)\s*</,
  },
  {
    name: "tracked-out uppercase label",
    message: "No uppercase eyebrow labels: write sentence-case text (no `uppercase` with `tracking-`).",
    pattern: /(?:uppercase[^"'`\n]*tracking-|tracking-[^"'`\n]*uppercase)/,
  },
  {
    name: "middle dot in UI text",
    message: 'No " · " separators: use separate, labelled sentence-case text or a comma.',
    pattern: / · /,
  },
  {
    name: "recoloured progress bar",
    message: "Progress bars use the --color-progress token: don't override the indicator's colour.",
    pattern: /data-\[slot=progress-indicator\]:bg-/,
  },
  {
    name: "colour with a missing opacity",
    message: "A colour class ends in “/” with no opacity (e.g. border-warning/): add the number, like /30.",
    pattern: /\b(?:bg|border|text|ring|outline|fill|stroke|from|to)-[a-z0-9-]+\/(?=["'`\s])/,
  },
]

describe("design-system rules", () => {
  const files = SOURCE_DIRS.flatMap((dir) => sourceFiles(join(ROOT, dir)))

  for (const rule of RULES) {
    it(`has no ${rule.name}`, () => {
      const offenders = files
        .filter((file) => rule.pattern.test(readFileSync(file, "utf8")))
        .map((file) => `${relative(ROOT, file)}: ${rule.message}`)
      expect(offenders).toEqual([])
    })
  }
})
