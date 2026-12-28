import "server-only";
import { randomInt } from "node:crypto";
import { revalidatePath } from "next/cache";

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
