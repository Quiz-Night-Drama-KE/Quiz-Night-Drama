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

const { joinGame } = await import("./actions");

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
});
