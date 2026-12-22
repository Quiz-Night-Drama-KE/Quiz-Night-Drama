import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
const { inOrder } = await import("./libraryQuery");

/** A query that records the order calls made on it. */
function recorder() {
  const calls: [string, boolean | undefined][] = [];
  const query = { order: (column: string, options?: { ascending: boolean }) => (calls.push([column, options?.ascending]), query) };
  return { query, calls };
}

describe("inOrder", () => {
  it.each([
    [undefined, [["created_at", false], ["id", undefined]]],
    ["most-asked", [["times_played", false], ["created_at", false], ["id", undefined]]],
    ["least-asked", [["times_played", true], ["created_at", false], ["id", undefined]]],
    ["az", [["text", true], ["id", undefined]]],
  ] as const)("orders %s in the database", (sort, expected) => {
    const { query, calls } = recorder();
    inOrder(query, sort);
    expect(calls).toEqual(expected);
  });
});
