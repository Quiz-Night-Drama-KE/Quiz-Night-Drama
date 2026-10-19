/**
 * Info slide formatting: **bold**, *italic*, and lines starting with "- " as bullets.
 * Parsed into plain data, then rendered as React elements, so host text is never
 * treated as HTML (guidelines.md: the info slide formatter outputs from a whitelist).
 */
export type Inline = { text: string; bold?: boolean; italic?: boolean };
export type Block = { kind: "paragraph"; parts: Inline[] } | { kind: "list"; items: Inline[][] };

export function parseInline(line: string): Inline[] {
  const parts: Inline[] = [];
  // **bold** first, then *italic*; anything else is plain text.
  const pattern = /\*\*(.+?)\*\*|\*(.+?)\*/g;
  let last = 0;
  for (const match of line.matchAll(pattern)) {
    if (match.index > last) parts.push({ text: line.slice(last, match.index) });
    if (match[1] !== undefined) parts.push(...parseInline(match[1]).map((part) => ({ ...part, bold: true })));
    else parts.push({ text: match[2], italic: true });
    last = match.index + match[0].length;
  }
  if (last < line.length) parts.push({ text: line.slice(last) });
  return parts;
}

const BULLET = /^\s*[-•*]\s+/;

export function parseSlideText(text: string): Block[] {
  const blocks: Block[] = [];
  for (const line of text.split(/\r?\n/)) {
    if (BULLET.test(line)) {
      const item = parseInline(line.replace(BULLET, ""));
      const last = blocks.at(-1);
      if (last?.kind === "list") last.items.push(item);
      else blocks.push({ kind: "list", items: [item] });
    } else if (line.trim()) {
      blocks.push({ kind: "paragraph", parts: parseInline(line.trim()) });
    }
  }
  return blocks;
}

/** Wraps the selected text in a marker (or adds bullets), returning the new text and selection. */
export function applyFormat(text: string, start: number, end: number, format: "bold" | "italic" | "list"): { text: string; start: number; end: number } {
  const selected = text.slice(start, end);
  if (format === "list") {
    const lineStart = text.lastIndexOf("\n", start - 1) + 1;
    const block = text.slice(lineStart, end || lineStart);
    const bulleted = (block || "").split("\n").map((line) => (BULLET.test(line) ? line : `- ${line}`)).join("\n");
    const next = text.slice(0, lineStart) + bulleted + text.slice(Math.max(end, lineStart + block.length));
    return { text: next, start: lineStart, end: lineStart + bulleted.length };
  }
  const marker = format === "bold" ? "**" : "*";
  const inner = selected || (format === "bold" ? "bold text" : "italic text");
  const next = text.slice(0, start) + marker + inner + marker + text.slice(end);
  return { text: next, start: start + marker.length, end: start + marker.length + inner.length };
}
