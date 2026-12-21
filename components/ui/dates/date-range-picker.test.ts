import { describe, expect, it } from "vitest";
import { describeRange } from "./date-range-picker";

describe("describeRange", () => {
  it("reads the range the way people say it", () => {
    expect(describeRange({})).toBe("All dates");
    expect(describeRange({ from: "2020-04-01", to: "2020-04-30" })).toBe("1 Apr 2020 – 30 Apr 2020");
    expect(describeRange({ from: "2020-04-18", to: "2020-04-18" })).toBe("18 Apr 2020");
    expect(describeRange({ from: "2020-04-01" })).toBe("From 1 Apr 2020");
    expect(describeRange({ to: "2020-04-30" })).toBe("Up to 30 Apr 2020");
  });
});
