import "server-only";
import { randomInt } from "node:crypto";
import { revalidatePath } from "next/cache";
import { z } from "zod";

export { id, SIGNED_OUT, UNIQUE_VIOLATION } from "@/lib/actions/common";
export type { ActionResult } from "@/lib/actions/common";

export function refresh(nightId: string) {
  revalidatePath(`/nights/${nightId}`);
  revalidatePath("/nights");
}

export function shuffled<T>(items: T[]): T[] {
  const copy = [...items];
  for (let index = copy.length - 1; index > 0; index--) {
    const swap = randomInt(index + 1);
    [copy[index], copy[swap]] = [copy[swap], copy[index]];
  }
  return copy;
}

/** The first message for each field of a failed form parse. */
export function fieldErrors<Field extends string>(issues: z.core.$ZodIssue[]): Partial<Record<Field, string>> {
  const errors: Partial<Record<Field, string>> = {};
  for (const issue of issues) errors[issue.path[0] as Field] ??= issue.message;
  return errors;
}
