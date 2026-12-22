import { describe, expect, it } from "vitest";
import { newNightSchema } from "./schema";

const night = { venue: "Kilimani Taproom", night_date: "2026-12-04", title: "Friday quiz" };

describe("new night details", () => {
  it("asks only for venue, date and title: the timer is set when going live", () => {
    expect(newNightSchema.parse({ ...night, question_seconds: "45", final_bonus: "on" })).toEqual(night);
  });
});
