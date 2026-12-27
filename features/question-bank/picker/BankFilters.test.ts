import { describe, expect, it } from "vitest";
import { bankFilterChips, withoutChip } from "./BankFilters";

describe("bankFilterChips", () => {
  it("shows the type filter as a chip, by the editor's name for it", () => {
    expect(bankFilterChips({ type: "range" })).toEqual([{ key: "type", label: "Type: Range" }]);
  });

  it("clears only the type when its chip is removed", () => {
    expect(withoutChip({ type: "music", difficulty: "hard" }, "type")).toEqual({ type: undefined, difficulty: "hard" });
  });

  it("shows no type chip when any type is allowed", () => {
    expect(bankFilterChips({})).toEqual([]);
  });
});
