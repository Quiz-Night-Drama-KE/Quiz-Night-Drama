import { describe, expect, it } from "vitest";
import { doneCount, isSetupComplete, type SetupState } from "./setup";

const none: SetupState = { hasVenue: false, hasImport: false, hasTeam: false, hasNight: false };
const all: SetupState = { hasVenue: true, hasImport: true, hasTeam: true, hasNight: true };

describe("setup progress", () => {
  it("counts done steps", () => {
    expect(doneCount(none)).toBe(0);
    expect(doneCount({ ...none, hasVenue: true, hasTeam: true })).toBe(2);
    expect(doneCount(all)).toBe(4);
  });

  it("is complete only when all four are done", () => {
    expect(isSetupComplete({ ...all, hasImport: false })).toBe(false);
    expect(isSetupComplete(all)).toBe(true);
  });
});
