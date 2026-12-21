import { describe, expect, it, vi } from "vitest";
vi.mock("server-only", () => ({}));
import { secondsLeft } from "../queries";

const REVEALED = "2026-11-22T20:00:00.000Z";
const at = (seconds: number) => new Date(REVEALED).getTime() + seconds * 1000;

describe("secondsLeft", () => {
  it("counts down from the night's seconds per question", () => {
    expect(secondsLeft("question", REVEALED, 30, at(0))).toBe(30);
    expect(secondsLeft("question", REVEALED, 30, at(10.2))).toBe(20);
  });

  it("stops at zero", () => {
    expect(secondsLeft("question", REVEALED, 30, at(45))).toBe(0);
  });

  it("has no clock outside a question, or before one is revealed", () => {
    expect(secondsLeft("marking", REVEALED, 30, at(1))).toBeNull();
    expect(secondsLeft("question", null, 30, at(1))).toBeNull();
  });
});
