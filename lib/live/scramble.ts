import { createHash } from "node:crypto";

function compareCodeUnits(a: string, b: string): number {
  if (a === b) return 0;
  return a < b ? -1 : 1;
}

export function scrambledItems(items: string[], questionId: string): string[] {
  const key = (item: string) => createHash("md5").update(item + questionId).digest("hex");
  return [...items].sort((a, b) => compareCodeUnits(key(a), key(b)));
}
