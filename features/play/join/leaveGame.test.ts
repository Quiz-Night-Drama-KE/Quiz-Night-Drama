// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
const rpc = vi.fn();
const deleteCookie = vi.fn();
const redirect = vi.fn();
const teamToken = vi.fn<() => Promise<string | null>>();
const loadPlayerView = vi.fn();
vi.mock("@/lib/supabase/admin", () => ({ createAdminClient: () => ({ rpc: vi.fn() }) }));
vi.mock("@/lib/supabase/server", () => ({ createClient: async () => ({ rpc }) }));
vi.mock("next/headers", () => ({ cookies: async () => ({ delete: deleteCookie }), headers: async () => new Headers() }));
vi.mock("next/navigation", () => ({ redirect: (path: string) => redirect(path) }));
vi.mock("./session", () => ({ cookieOptions: {}, DEVICE_COOKIE: "d", TEAM_COOKIE: "t", loadPlayerView: () => loadPlayerView(), teamToken: () => teamToken() }));

const { leaveGame, submitAnswer, submitCheckin } = await import("../actions");

describe("leaveGame", () => {
  beforeEach(() => {
    rpc.mockReset().mockResolvedValue({ error: null });
    deleteCookie.mockReset();
    redirect.mockReset();
  });

  it("removes the team, so its name leaves the venue screen, then forgets it on this phone", async () => {
    teamToken.mockResolvedValue("team-token");
    await leaveGame();
    expect(rpc).toHaveBeenCalledWith("leave_game", { team_token: "team-token" });
    expect(deleteCookie).toHaveBeenCalledWith("t");
    expect(redirect).toHaveBeenCalledWith("/join");
  });

  it("still leaves on this phone when removing the team fails", async () => {
    teamToken.mockResolvedValue("team-token");
    rpc.mockResolvedValue({ error: { message: "network" } });
    await leaveGame();
    expect(deleteCookie).toHaveBeenCalledWith("t");
    expect(redirect).toHaveBeenCalledWith("/join");
  });

  it("just goes back to joining when this phone isn't in a team", async () => {
    teamToken.mockResolvedValue(null);
    await leaveGame();
    expect(rpc).not.toHaveBeenCalled();
    expect(redirect).toHaveBeenCalledWith("/join");
  });
});

describe("submitAnswer", () => {
  it("says the answer is already locked in when the team answers twice", async () => {
    teamToken.mockResolvedValue("team-token");
    const QUESTION = "6f1c2b8e-4a5d-4c3b-9e2f-1a2b3c4d5e6f";
    loadPlayerView.mockResolvedValue({ current: [{ id: QUESTION, type: "button", options: ["Mombasa", "Nairobi"] }] });
    rpc.mockResolvedValue({ error: { code: "TNP08" } });
    expect(await submitAnswer("6f1c2b8e-4a5d-4c3b-9e2f-1a2b3c4d5e6f", "Nairobi")).toEqual({ error: "Your answer is already locked in." });
  });
});

describe("submitCheckin", () => {
  it("sends the team's pick, and refuses anything but the 4 answers", async () => {
    teamToken.mockResolvedValue("team-token");
    rpc.mockResolvedValue({ error: null });
    expect(await submitCheckin(2)).toEqual({});
    expect(rpc).toHaveBeenCalledWith("submit_checkin", { team_token: "team-token", picked: 2 });
    expect(await submitCheckin(7)).toEqual({ error: "Pick one of the answers." });
  });

  it("says the team has already answered when it tries to change its pick", async () => {
    teamToken.mockResolvedValue("team-token");
    rpc.mockResolvedValue({ error: { code: "TNP11", message: "Your team has already answered." } });
    expect(await submitCheckin(1)).toEqual({ error: "Your team has already answered." });
  });
});
