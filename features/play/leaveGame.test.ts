// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
const rpc = vi.fn();
const deleteCookie = vi.fn();
const redirect = vi.fn();
const teamToken = vi.fn<() => Promise<string | null>>();
vi.mock("@/lib/supabase/admin", () => ({ createAdminClient: () => ({ rpc: vi.fn() }) }));
vi.mock("@/lib/supabase/server", () => ({ createClient: async () => ({ rpc }) }));
vi.mock("next/headers", () => ({ cookies: async () => ({ delete: deleteCookie }), headers: async () => new Headers() }));
vi.mock("next/navigation", () => ({ redirect: (path: string) => redirect(path) }));
vi.mock("./session", () => ({ cookieOptions: {}, DEVICE_COOKIE: "d", TEAM_COOKIE: "t", loadPlayerView: vi.fn(), teamToken: () => teamToken() }));

const { leaveGame } = await import("./actions");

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
