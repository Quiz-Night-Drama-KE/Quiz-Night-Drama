import { describe, expect, it } from "vitest";
import { type BankQuestion, pickQuestions } from "./pick";

const question = (
  id: string,
  nightId: string | null,
  text: string,
  lastUsedOn: string | null = null,
): BankQuestion => ({ id, nightId, text, lastUsedOn });

/** A repeatable stand-in for Math.random. */
function seeded(seed: number) {
  let state = seed;
  return () => {
    // mulberry32
    state = (state + 0x6d2b79f5) | 0;
    let mixed = Math.imul(state ^ (state >>> 15), 1 | state);
    mixed = (mixed + Math.imul(mixed ^ (mixed >>> 7), 61 | mixed)) ^ mixed;
    return ((mixed ^ (mixed >>> 14)) >>> 0) / 4294967296;
  };
}

const bank = [
  question("a1", "night-a", "Which river is the longest in Kenya?"),
  question("a2", "night-a", "What is the capital of Kenya?"),
  question("a3", "night-a", "Which lake borders Kenya, Uganda and Tanzania?"),
  question("a4", "night-a", "Name Kenya's highest mountain."),
  question("b1", "night-b", "Which county is Lamu in?"),
  question("b2", "night-b", "Who was Kenya's first president?"),
  question("c1", "night-c", "What year did Kenya gain independence?"),
];

describe("pickQuestions", () => {
  it("spreads questions kept outside any night as if they came from one night", () => {
    const kept = [
      question("k1", null, "Which ocean borders Kenya?"),
      question("k2", null, "What is Kenya's currency?"),
      question("k3", null, "Which city is Kenya's main port?"),
      question("k4", null, "What colour is the middle stripe of Kenya's flag?"),
      question("d1", "night-d", "Which animal is on Kenya's coat of arms?"),
    ];
    const picked = pickQuestions(kept, 4, { maxPerNight: 3, random: seeded(3) });
    expect(picked).toHaveLength(4);
    expect(picked.map((entry) => entry.id)).toContain("d1");
  });

  it("picks the number asked for when the bank allows", () => {
    expect(pickQuestions(bank, 5, { random: seeded(1) })).toHaveLength(5);
  });

  it("takes no more than the cap from any one past night while the others can fill the round", () => {
    for (let seed = 1; seed <= 20; seed++) {
      const picked = pickQuestions(bank, 5, {
        maxPerNight: 2,
        random: seeded(seed),
      });
      expect(
        picked.filter((entry) => entry.nightId === "night-a").length,
      ).toBeLessThanOrEqual(2);
    }
  });

  it("spreads across nights first, then tops up from the same nights instead of coming up short", () => {
    const spread = pickQuestions(bank, 3, { maxPerNight: 1, random: seeded(3) });
    expect(new Set(spread.map((entry) => entry.nightId)).size).toBe(3);
    expect(
      pickQuestions(bank, 7, { maxPerNight: 1, random: seeded(3) }),
    ).toHaveLength(7);
  });

  it("returns fewer only when the bank has no more distinct questions", () => {
    expect(pickQuestions(bank, 12, { random: seeded(4) })).toHaveLength(7);
  });

  it("skips near-duplicates of each other and of questions already in the night", () => {
    const withCopy = [
      ...bank,
      question("d1", "night-d", "What is the capital of Kenya"),
    ];
    const picked = pickQuestions(withCopy, 8, {
      maxPerNight: 4,
      avoidTexts: ["Which river is the longest in Kenya?"],
      random: seeded(5),
    });
    expect(picked.map((entry) => entry.id)).not.toContain("a1");
    expect(
      picked.filter((entry) => ["a2", "d1"].includes(entry.id)),
    ).toHaveLength(1);
  });

  it("favours questions not used recently", () => {
    const today = new Date("2026-10-20");
    const mixed = [
      question("old", "n1", "Fresh question about rivers", "2025-01-01"),
      question("recent", "n2", "Stale question about lakes", "2026-10-01"),
    ];
    let freshFirst = 0;
    for (let seed = 1; seed <= 200; seed++) {
      if (
        pickQuestions(mixed, 1, { today, random: seeded(seed) })[0].id === "old"
      )
        freshFirst++;
    }
    expect(freshFirst).toBeGreaterThan(120);
  });
});

describe("pickQuestions with out-of-date questions", () => {
  it("picks questions flagged as out of date less often", () => {
    const fresh = {
      id: "f",
      nightId: "a",
      text: "Capital of Kenya?",
      lastUsedOn: null,
    };
    const dated = {
      id: "d",
      nightId: "b",
      text: "Current Miss Universe?",
      lastUsedOn: null,
      outOfDate: "Changes yearly.",
    };
    let datedFirst = 0;
    let seed = 1;
    const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    for (let run = 0; run < 400; run++) {
      if (pickQuestions([fresh, dated], 1, { random })[0].id === "d")
        datedFirst++;
    }
    expect(datedFirst).toBeLessThan(140);
    expect(datedFirst).toBeGreaterThan(0);
  });
});
