import { describe, expect, it } from "vitest";
import { teamLimitsSchema } from "./teamLimits";

describe("teamLimitsSchema", () => {
  it("treats blank limits as no limit", () => {
    expect(teamLimitsSchema.parse({ maxTeams: "", playersPerTeam: undefined })).toEqual({ maxTeams: null, playersPerTeam: null, questionSeconds: null });
  });

  it("accepts whole numbers in range", () => {
    expect(teamLimitsSchema.parse({ maxTeams: "12", playersPerTeam: 6 })).toEqual({ maxTeams: 12, playersPerTeam: 6, questionSeconds: null });
  });

  it.each([
    [{ maxTeams: "0" }, "maxTeams"],
    [{ maxTeams: "101" }, "maxTeams"],
    [{ maxTeams: "2.5" }, "maxTeams"],
    [{ maxTeams: "abc" }, "maxTeams"],
    [{ playersPerTeam: "21" }, "playersPerTeam"],
  ])("rejects %o", (input, field) => {
    const result = teamLimitsSchema.safeParse({ maxTeams: "", playersPerTeam: "", ...input });
    expect(result.success).toBe(false);
    expect(result.error?.issues[0].path).toEqual([field]);
  });
});
