import { describe, expect, it } from "vitest";
import { initialsFor } from "./identity";

describe("initialsFor", () => {
  it("takes the first letters of a name or an email's parts", () => {
    expect(initialsFor("Imali Kenyani")).toBe("IK");
    expect(initialsFor("rachel.kenyani@pixeledge.io")).toBe("RK");
    expect(initialsFor("host@example.com")).toBe("HO");
    expect(initialsFor("")).toBe("?");
  });
});
