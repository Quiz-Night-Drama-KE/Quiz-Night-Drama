import { describe, expect, it } from "vitest";
import { slideImageUrl } from "./slideImages";

describe("slideImageUrl", () => {
  it("builds the public URL for paths we create, and nothing else", () => {
    const path = "00000000-0000-4000-8000-000000000001/3f2b6f8e-1d2c-4b5a-9e8f-7a6b5c4d3e2f.jpg";
    expect(slideImageUrl(path)).toMatch(/\/storage\/v1\/object\/public\/slide-images\/00000000-0000-4000-8000-000000000001\/3f2b6f8e-.*\.jpg$/);
    expect(slideImageUrl("../secrets.jpg")).toBeNull();
    expect(slideImageUrl("https://evil.example/x.jpg")).toBeNull();
    expect(slideImageUrl(null)).toBeNull();
  });
});
