import { describe, expect, it } from "vitest";
import { canRemoveMember, deletionWarning, manageableRoles } from "./members";

describe("manageableRoles", () => {
  it("lets the owner manage admins and hosts, admins manage hosts, hosts nobody", () => {
    expect(manageableRoles("owner")).toEqual(["admin", "host"]);
    expect(manageableRoles("admin")).toEqual(["host"]);
    expect(manageableRoles("host")).toEqual([]);
  });
});

describe("canRemoveMember", () => {
  it("lets the owner remove admins and hosts, and admins remove hosts", () => {
    expect(canRemoveMember({ userId: "a", role: "owner" }, { userId: "b", role: "admin" })).toBe(true);
    expect(canRemoveMember({ userId: "a", role: "admin" }, { userId: "b", role: "host" })).toBe(true);
  });

  it("stops admins removing admins, anyone removing the owner, hosts removing anyone, and removing yourself", () => {
    expect(canRemoveMember({ userId: "a", role: "admin" }, { userId: "b", role: "admin" })).toBe(false);
    expect(canRemoveMember({ userId: "a", role: "admin" }, { userId: "b", role: "owner" })).toBe(false);
    expect(canRemoveMember({ userId: "a", role: "host" }, { userId: "b", role: "host" })).toBe(false);
    expect(canRemoveMember({ userId: "a", role: "owner" }, { userId: "a", role: "owner" })).toBe(false);
  });
});

describe("deletionWarning", () => {
  it("warns a solo owner their account goes too", () => {
    expect(deletionWarning({ memberCount: 1, accountsDeleted: 1 })).toContain("Your Trivia Night account will be deleted");
  });

  it("warns when every member's account will be deleted", () => {
    expect(deletionWarning({ memberCount: 4, accountsDeleted: 4 })).toBe("All 4 members, including you, will have their Trivia Night accounts deleted and be signed out.");
  });

  it("says who keeps their account because they're in other organizations", () => {
    expect(deletionWarning({ memberCount: 4, accountsDeleted: 3 })).toBe("3 members whose only organization this is will have their accounts deleted. 1 member in other organizations keeps their account there.");
  });
});
