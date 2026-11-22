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

describe("bankCountFor leaves out this night's own questions", () => {
  it("doesn't count questions already in the night as ones to pick", async () => {
    const { bankCountFor } = await import("./bankCoverage");
    const overview = { topics: [{ name: "Kenyan Music", count: 3 }, { name: "Sport", count: 5 }], untagged: 2 };
    // The 3 Kenyan Music questions are the ones just written into this round.
    expect(bankCountFor("Kenyan Music", overview, ["Kenyan Music", "kenyan music ", "Kenyan Music"])).toBe(0);
    expect(bankCountFor("Sport", overview, ["Kenyan Music"])).toBe(5);
    // A mixed round draws from everything, so every question in the night comes off.
    expect(bankCountFor("General Knowledge", overview, ["Kenyan Music", null])).toBe(8);
  });
});

describe("bankCountFor with broad categories", () => {
  it("counts a round's category too, so a Kenyan Music round draws on Entertainment", async () => {
    const { bankCountFor } = await import("./bankCoverage");
    const overview = { topics: [{ name: "Entertainment", count: 30 }, { name: "Kenyan Music", count: 2 }], untagged: 0 };
    expect(bankCountFor("Kenyan Music", overview)).toBe(32);
    expect(bankCountFor("Kenyan Music", overview, ["Kenyan Music", "Kenyan Music"])).toBe(30);
  });
});
