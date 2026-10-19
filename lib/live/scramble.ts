import { createHash } from "node:crypto";

/** Plain code-unit order, matching the database's ordering of hex strings. */
function compareCodeUnits(a: string, b: string): number {
  if (a === b) return 0;
  return a < b ? -1 : 1;
}

/**
 * The fixed scrambled order teams see reorder items in. Matches the database's
 * `order by md5(item || question_id)`, so the venue screen and phones agree.
 */
export function scrambledItems(items: string[], questionId: string): string[] {
  // MD5 here is only a deterministic shuffle seed shared with the database, not security-sensitive.
  const key = (item: string) => createHash("md5").update(item + questionId).digest("hex"); // NOSONAR
  return [...items].sort((a, b) => compareCodeUnits(key(a), key(b)));
}
