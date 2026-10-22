import { describe, expect, it } from "vitest";
import { isCurrentSection } from "./navigation";

describe("isCurrentSection", () => {
  it("matches the section and the pages inside it", () => {
    expect(isCurrentSection("/plan", "/plan")).toBe(true);
    expect(isCurrentSection("/plan/abc", "/plan")).toBe(true);
  });

  it("doesn't match other sections", () => {
    expect(isCurrentSection("/live", "/plan")).toBe(false);
    expect(isCurrentSection("/planx", "/plan")).toBe(false);
  });
});
