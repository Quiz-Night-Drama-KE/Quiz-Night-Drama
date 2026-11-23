import { describe, expect, it } from "vitest";
import { newNightSchema } from "./schema";

const night = { venue: "Kilimani Taproom", night_date: "2026-12-04", title: "Friday quiz" };

describe("seconds per question", () => {
  it("accepts 5 to 300 whole seconds", () => {
    expect(newNightSchema.parse({ ...night, question_seconds: "30" }).question_seconds).toBe(30);
    expect(newNightSchema.safeParse({ ...night, question_seconds: "300" }).success).toBe(true);
  });

  it("explains values outside the limits", () => {
    const message = (value: string) => newNightSchema.safeParse({ ...night, question_seconds: value }).error?.issues[0].message;
    expect(message("3")).toBe("Give teams at least 5 seconds.");
    expect(message("400")).toBe("Keep it to 300 seconds (5 minutes) or less.");
    expect(message("12.5")).toBe("Use a whole number of seconds.");
  });
});

describe("double points on the last question", () => {
  it("is on only when the box is ticked", () => {
    expect(newNightSchema.parse({ ...night, question_seconds: "30", final_bonus: "on" }).final_bonus).toBe(true);
    expect(newNightSchema.parse({ ...night, question_seconds: "30", final_bonus: "" }).final_bonus).toBe(false);
    expect(newNightSchema.parse({ ...night, question_seconds: "30" }).final_bonus).toBe(false);
  });
});
