// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
const rpc = vi.fn();
vi.mock("@/lib/supabase/admin", () => ({ createAdminClient: () => ({ rpc }) }));
vi.mock("@/lib/supabase/server", () => ({ createClient: vi.fn() }));
vi.mock("next/headers", () => ({
  cookies: async () => ({ get: () => ({ value: "device-key" }), set: vi.fn() }),
  headers: async () => new Headers(),
}));
vi.mock("next/navigation", () => ({ redirect: vi.fn() }));
vi.mock("./session", () => ({ cookieOptions: {}, DEVICE_COOKIE: "d", TEAM_COOKIE: "t", loadPlayerView: vi.fn(), teamToken: vi.fn() }));

const { joinGame, rejoinTeam } = await import("../actions");

function form(pin: string, name: string): FormData {
  const data = new FormData();
  data.set("pin", pin);
  data.set("name", name);
  return data;
}

describe("joinGame team names", () => {
  beforeEach(() => rpc.mockReset());

  it("refuses a name with no letters or numbers before asking the database", async () => {
    expect(await joinGame({}, form("482913", "!!! ..."))).toMatchObject({ field: "name", error: "Use some letters or numbers in your team name." });
    expect(rpc).not.toHaveBeenCalled();
  });

  it("explains a taken or look-alike name", async () => {
    rpc.mockResolvedValue({ data: null, error: { code: "TNP03", message: "Another team already has that name." } });
    expect(await joinGame({}, form("482913", "Brain iacs!"))).toMatchObject({
      field: "name",
      error: "Another team already has that name, or one that looks the same. Try another.",
    });
  });

  it("refuses an offensive name before asking the database", async () => {
    for (const name of ["Fuck Yeah", "Wa-Malaya", "sh1t"]) {
      expect(await joinGame({}, form("482913", name))).toMatchObject({ field: "name", error: "Pick a different team name: that one isn't allowed." });
    }
    expect(rpc).not.toHaveBeenCalled();
  });

  it("lets an innocent look-alike name through to the database", async () => {
    rpc.mockResolvedValue({ data: [{ team_token: "tok" }], error: null });
    await joinGame({}, form("482913", "Scunthorpe United"));
    expect(rpc).toHaveBeenCalledOnce();
  });
});

describe("rejoinTeam", () => {
  const rejoin = (pin: string, code: string) => {
    const data = new FormData();
    data.set("pin", pin);
    data.set("code", code);
    return rejoinTeam({}, data);
  };
  beforeEach(() => rpc.mockReset());

  it("checks the PIN and code before asking the database", async () => {
    expect(await rejoin("48291", "K7Q2M")).toMatchObject({ field: "pin" });
    expect(await rejoin("482913", "K7Q")).toMatchObject({ field: "code", error: "Enter your team’s 5-character code." });
    expect(rpc).not.toHaveBeenCalled();
  });

  it("moves the team to this phone with the code, ignoring case and spaces", async () => {
    rpc.mockResolvedValue({ data: [{ team_token: "new-token", joined_game_id: "g", error_code: null }], error: null });
    await rejoin("482 913", "k7q 2m");
    expect(rpc).toHaveBeenCalledWith("rejoin_team", expect.objectContaining({ game_pin: "482913", team_code: "K7Q2M", device_key: "device-key" }));
  });

  it("explains a wrong code or a phone already in another team", async () => {
    rpc.mockResolvedValue({ data: [{ team_token: null, joined_game_id: null, error_code: "TNP02" }], error: null });
    expect(await rejoin("482913", "K7Q2M")).toMatchObject({ field: "code", error: "No team with that code is playing with that PIN. Check both." });
    rpc.mockResolvedValue({ data: null, error: { code: "TNP09" } });
    expect(await rejoin("482913", "K7Q2M")).toMatchObject({ error: "This phone is already playing in another team." });
  });
});
