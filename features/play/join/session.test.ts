import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
const cookieValue = vi.fn<() => string | undefined>();
vi.mock("next/headers", () => ({ cookies: async () => ({ get: () => (cookieValue() ? { value: cookieValue() } : undefined) }) }));
const rpc = vi.fn();
vi.mock("@/lib/supabase/server", () => ({ createClient: async () => ({ rpc }) }));
const buildPlayerView = vi.fn();
vi.mock("@/lib/live/playerView", () => ({ buildPlayerView: (raw: unknown) => buildPlayerView(raw) }));

const { loadPlayerState, loadPlayerView, PlayerThrottledError } = await import("./session");

describe("loadPlayerState", () => {
  beforeEach(() => {
    cookieValue.mockReset();
    rpc.mockReset();
    buildPlayerView.mockReset();
  });

  it("says a phone with no team cookie hasn't joined", async () => {
    expect(await loadPlayerState()).toEqual({ status: "not_joined" });
    expect(rpc).not.toHaveBeenCalled();
  });

  it("says the game ended when the team's game is closed", async () => {
    cookieValue.mockReturnValue("token");
    rpc.mockResolvedValue({ data: null, error: null });
    buildPlayerView.mockReturnValue(null);
    expect(await loadPlayerState()).toEqual({ status: "ended" });
  });

  it("returns the closed game's view for the post-game recap", async () => {
    cookieValue.mockReturnValue("token");
    const view = { gameId: "g", phase: "closed" };
    rpc.mockResolvedValue({ data: { raw: true }, error: null });
    buildPlayerView.mockReturnValue(view);
    expect(await loadPlayerState()).toEqual({ status: "ended", view });
  });

  it("returns the view while playing", async () => {
    cookieValue.mockReturnValue("token");
    rpc.mockResolvedValue({ data: { raw: true }, error: null });
    buildPlayerView.mockReturnValue({ gameId: "g" });
    expect(await loadPlayerState()).toEqual({ status: "playing", view: { gameId: "g" } });
  });

  it("throws when the database fails, rather than claiming the game ended", async () => {
    cookieValue.mockReturnValue("token");
    rpc.mockResolvedValue({ data: null, error: { code: "500", message: "down" } });
    const consoleError = vi.mocked(console.error).mockImplementation(() => {});
    await expect(loadPlayerState()).rejects.toThrow();
    expect(await loadPlayerView()).toBeNull();
    expect(consoleError).toHaveBeenCalledWith("Couldn't load player view", "500", "down");
    consoleError.mockClear();
  });

  it("reports a throttled read as such, without logging the team's token or treating the game as ended", async () => {
    cookieValue.mockReturnValue("token");
    rpc.mockResolvedValue({ data: null, error: { code: "TNP12", message: "Slow down a moment, then try again." } });
    await expect(loadPlayerState()).rejects.toBeInstanceOf(PlayerThrottledError);
    expect(buildPlayerView).not.toHaveBeenCalled();
  });

  it("doesn't fall back to the built-in check-in when reading the frozen one fails", async () => {
    cookieValue.mockReturnValue("token");
    buildPlayerView.mockReturnValue({ gameId: "g", phase: "marking", checkin: { builtIn: true } });
    rpc.mockImplementation(async (name: string) =>
      name === "player_checkin" ? { data: null, error: { code: "TNP12", message: "x" } } : { data: { raw: true }, error: null });
    await expect(loadPlayerState()).rejects.toBeInstanceOf(PlayerThrottledError);
  });

  it("asks for the check-in once per refresh during a check-in break", async () => {
    cookieValue.mockReturnValue("token");
    buildPlayerView.mockReturnValue({ gameId: "g", phase: "marking", checkin: null });
    rpc.mockImplementation(async (name: string) =>
      name === "player_checkin" ? { data: { isFrozen: false, checkin: null }, error: null } : { data: { raw: true }, error: null });
    await loadPlayerState();
    expect(rpc.mock.calls.filter(([name]) => name === "player_checkin")).toHaveLength(1);
  });
});
