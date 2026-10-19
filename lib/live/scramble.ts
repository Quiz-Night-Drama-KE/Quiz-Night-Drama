import { createHash } from "node:crypto";

/**
 * The fixed scrambled order teams see reorder items in. Matches the database's
 * `order by md5(item || question_id)`, so the venue screen and phones agree.
 */
export function scrambledItems(items: string[], questionId: string): string[] {
  const key = (item: string) => createHash("md5").update(item + questionId).digest("hex");
  return [...items].sort((a, b) => (key(a) < key(b) ? -1 : key(a) > key(b) ? 1 : 0));
}
