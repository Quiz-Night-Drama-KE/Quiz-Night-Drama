import { describe, expect, it, vi } from "vitest";

const loadPlayerState = vi.fn();
vi.mock("@/features/play/join/session", () => ({ loadPlayerState: () => loadPlayerState() }));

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
});
