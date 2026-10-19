import { describe, expect, it } from "vitest";
import { isCurrentSection } from "./navigation";

describe("isCurrentSection", () => {
  it("matches the section and the pages inside it", () => {
    expect(isCurrentSection("/library", "/library")).toBe(true);
    expect(isCurrentSection("/library/abc", "/library")).toBe(true);
  });

  it("doesn't match other sections", () => {
    expect(isCurrentSection("/live", "/library")).toBe(false);
    expect(isCurrentSection("/libraryx", "/library")).toBe(false);
  });
});
