import { createHash } from "node:crypto";
import { describe, expect, it } from "vitest";
import { scrambledItems } from "./scramble";

describe("scrambledItems", () => {
  it("orders items by md5(item + question id), like the database, and keeps every item", () => {
    const items = ["Kenyatta", "Moi", "Kibaki", "Uhuru"];
    const result = scrambledItems(items, "q-1");
    // Not security-sensitive: mirrors the deterministic shuffle seed.
    const md5 = (item: string) => createHash("md5").update(`${item}q-1`).digest("hex"); // NOSONAR
    const byText = (a: string, b: string) => a.localeCompare(b);
    expect([...result].sort(byText)).toEqual([...items].sort(byText));
    const hashes = result.map(md5);
    expect(hashes).toEqual([...hashes].sort(byText));
    expect(scrambledItems(items, "q-1")).toEqual(result);
  });
});
