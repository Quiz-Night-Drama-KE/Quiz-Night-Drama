import { readFileSync, readdirSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { AI_FEATURE_WEIGHTS, AI_LIMIT_CODES, aiLimitMessage } from "./limits";

describe("aiLimitMessage", () => {
  it("explains the daily allowance and the per-minute limit", () => {
    expect(aiLimitMessage(AI_LIMIT_CODES.daily)).toContain("today’s AI allowance");
    expect(aiLimitMessage(AI_LIMIT_CODES.platform)).toContain("AI is busy across Quiz Night Drama");
    expect(aiLimitMessage(AI_LIMIT_CODES.perMinute)).toBe("You’re using AI very quickly. Wait a minute, then try again.");
  });

  it("explains a missing membership, and falls back for anything else", () => {
    expect(aiLimitMessage("42501")).toContain("don’t have access");
    expect(aiLimitMessage(undefined)).toBe("AI isn’t available right now. Try again, or carry on by hand.");
  });
});

describe("AI_FEATURE_WEIGHTS", () => {
  it("matches the database's private.ai_feature_weight, in its latest migration", () => {
    const definitions = readdirSync("supabase/migrations")
      .sort()
      .map((name) => readFileSync(`supabase/migrations/${name}`, "utf8"))
      .flatMap((sql) => sql.match(/function private\.ai_feature_weight[\s\S]*?\$\$[\s\S]*?\$\$/g) ?? []);
    const latest = definitions.at(-1) ?? "";
    const fallback = Number(/else (\d+)/.exec(latest)?.[1]);
    for (const [feature, weight] of Object.entries(AI_FEATURE_WEIGHTS)) {
      const listed = new RegExp(`when '${feature}' then (\\d+)`).exec(latest)?.[1];
      expect(listed ? Number(listed) : fallback, feature).toBe(weight);
    }
  });
});
