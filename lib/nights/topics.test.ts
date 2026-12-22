import { describe, expect, it } from "vitest";
import { roundWithTopic } from "./topics";

describe("roundWithTopic", () => {
  it("finds the round that already has the topic, ignoring case and spaces", () => {
    expect(roundWithTopic("  art ", ["Music", "Art"])).toBe(2);
  });

  it("is null for a new topic", () => {
    expect(roundWithTopic("Sports", ["Music", "Art"])).toBeNull();
  });

  it("lets mixed rounds like General Knowledge repeat", () => {
    expect(roundWithTopic("General Knowledge", ["General Knowledge"])).toBeNull();
  });
});
