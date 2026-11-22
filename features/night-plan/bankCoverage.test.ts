import { describe, expect, it } from "vitest";
import { bankCountFor, bankShortfallHint } from "./bankCoverage";

const overview = { topics: [{ name: "History", count: 12 }, { name: "Music", count: 3 }], untagged: 5 };

describe("bankCountFor", () => {
  it("counts a topic's questions, ignoring case and spaces", () => {
    expect(bankCountFor(" history ", overview)).toBe(12);
    expect(bankCountFor("Sport", overview)).toBe(0);
  });

  it("counts every question, untagged included, for a mixed round", () => {
    expect(bankCountFor("General Knowledge", overview)).toBe(20);
  });
});

describe("bankShortfallHint", () => {
  it("says nothing when the database can fill the round, or the round is full", () => {
    expect(bankShortfallHint("History", 12, 10)).toBeNull();
    expect(bankShortfallHint("Sport", 0, 0)).toBeNull();
  });

  it("suggests AI when the database has none or too few", () => {
    expect(bankShortfallHint("Sport", 0, 10)).toBe("Your database has no Sport questions yet, so fill the gaps with AI or add your own.");
    expect(bankShortfallHint("Music", 3, 10)).toBe("Your database has only 3 Music questions, fewer than the 10 this round still needs. Pick those, then fill the gaps with AI.");
    expect(bankShortfallHint("General Knowledge", 0, 5)).toBe("Your database has no questions yet, so fill the gaps with AI or add your own.");
  });
});
