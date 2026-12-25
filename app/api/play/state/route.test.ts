import { describe, expect, it, vi } from "vitest";

const loadPlayerState = vi.fn();
class PlayerThrottledError extends Error {}
vi.mock("@/features/play/join/session", () => ({ loadPlayerState: () => loadPlayerState(), PlayerThrottledError }));

async function get() {
  const { GET } = await import("./route");
  return GET();
}

describe("GET /api/play/state", () => {
  it("returns where the phone stands, never cached", async () => {
    loadPlayerState.mockImplementation(async () => ({ status: "not_joined" }));
    const response = await get();
    expect(response.status).toBe(200);
    expect(response.headers.get("Cache-Control")).toBe("no-store");
    expect(await response.json()).toEqual({ status: "not_joined" });
  });

  it("answers 503 when the game can't be read, so the phone retries instead of showing 'ended'", async () => {
    loadPlayerState.mockImplementation(async () => {
      throw new Error("db down");
    });
    const response = await get();
    expect(response.status).toBe(503);
  });

  it("answers 429 with a friendly message when the phone asked too often", async () => {
    loadPlayerState.mockImplementation(async () => {
      throw new PlayerThrottledError("Slow down a moment, then try again.");
    });
    const response = await get();
    expect(response.status).toBe(429);
    expect(response.headers.get("Retry-After")).toBe("10");
    expect(await response.json()).toEqual({ error: "slow_down", message: "Slow down a moment, then try again." });
  });
});
