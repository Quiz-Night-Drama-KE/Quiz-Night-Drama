import { describe, expect, it } from "vitest";
import { canRemoveMember } from "./members";

describe("canRemoveMember", () => {
  it("lets owners and admins remove hosts and admins", () => {
    expect(canRemoveMember({ userId: "a", role: "owner" }, { userId: "b", role: "admin" })).toBe(true);
    expect(canRemoveMember({ userId: "a", role: "admin" }, { userId: "b", role: "host" })).toBe(true);
  });

  it("never lets hosts remove anyone, or anyone remove the owner or themselves", () => {
    expect(canRemoveMember({ userId: "a", role: "host" }, { userId: "b", role: "host" })).toBe(false);
    expect(canRemoveMember({ userId: "a", role: "admin" }, { userId: "b", role: "owner" })).toBe(false);
    expect(canRemoveMember({ userId: "a", role: "admin" }, { userId: "a", role: "admin" })).toBe(false);
  });
});
