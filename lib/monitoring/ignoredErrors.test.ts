import { describe, expect, it } from "vitest";
import type { ErrorEvent } from "@sentry/nextjs";
import { dropExpectedErrors, PRODUCTION_HOST } from "./ignoredErrors";

const eventWith = (value: string) => ({ type: undefined, exception: { values: [{ type: "TurnstileError", value }] } }) as ErrorEvent;
const turnstileDomainError = eventWith("[Cloudflare Turnstile] Error: 110200.");

describe("dropExpectedErrors", () => {
  it("drops Turnstile's address-not-allowed error on a deploy's own Vercel address", () => {
    expect(dropExpectedErrors(turnstileDomainError, "quiz-night-drama-kd5w26nd6-mugurukiwan-2920.vercel.app")).toBeNull();
  });

  it("still reports it on the live site, where it means Turnstile is misconfigured", () => {
    expect(dropExpectedErrors(turnstileDomainError, PRODUCTION_HOST)).toBe(turnstileDomainError);
  });

  it("still reports it on a custom domain", () => {
    expect(dropExpectedErrors(turnstileDomainError, "quiznightdrama.co.ke")).toBe(turnstileDomainError);
  });

  it("keeps other errors on deploy addresses", () => {
    const other = eventWith("[Cloudflare Turnstile] Error: 300030.");
    expect(dropExpectedErrors(other, "quiz-night-drama-abc123-team.vercel.app")).toBe(other);
    const crash = eventWith("Cannot read properties of undefined");
    expect(dropExpectedErrors(crash, "quiz-night-drama-abc123-team.vercel.app")).toBe(crash);
  });
});
