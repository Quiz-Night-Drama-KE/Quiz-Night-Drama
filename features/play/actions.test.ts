import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  cookieStore: { get: vi.fn(), set: vi.fn(), delete: vi.fn() },
  adminRpc: vi.fn(),
  rpc: vi.fn(),
  teamToken: vi.fn(),
  loadPlayerView: vi.fn(),
}));

vi.mock("server-only", () => ({}));
vi.mock("next/headers", () => ({
  cookies: async () => mocks.cookieStore,
  headers: async () => new Headers({ "x-forwarded-for": "203.0.113.9" }),
}));
vi.mock("next/navigation", () => ({
  redirect: (path: string) => {
    throw new Error(`REDIRECT:${path}`);
  },
}));
vi.mock("@/lib/supabase/admin", () => ({ createAdminClient: () => ({ rpc: mocks.adminRpc }) }));
vi.mock("@/lib/supabase/server", () => ({ createClient: async () => ({ rpc: mocks.rpc }) }));
vi.mock("./join/session", () => ({
  cookieOptions: {},
  DEVICE_COOKIE: "tn_device",
  TEAM_COOKIE: "tn_team",
  teamToken: mocks.teamToken,
  loadPlayerView: mocks.loadPlayerView,
}));

const { joinGame, rejoinTeam, submitAnswer, flagMark, leaveGame, submitCheckin } = await import("./actions");

const QUESTION = "00000000-0000-4000-8000-000000000003";

function form(values: Record<string, string>) {
  const data = new FormData();
  for (const [key, value] of Object.entries(values)) data.set(key, value);
  return data;
}

// These actions log unexpected errors on purpose; the shared setup fails tests that leave console.error calls behind.
afterEach(() => vi.mocked(console.error).mockClear());

beforeEach(() => {
  vi.clearAllMocks();
  vi.spyOn(console, "error").mockImplementation(() => {});
  mocks.cookieStore.get.mockReturnValue(undefined);
  mocks.teamToken.mockResolvedValue("token");
  mocks.rpc.mockResolvedValue({ data: null, error: null });
});

// Expected failures are logged on purpose; the global setup fails on any other console.error.
afterEach(() => {
  vi.mocked(console.error).mockClear();
});

describe("joinGame", () => {
  it("rejects a short PIN, an empty, long or symbol-only name", async () => {
    expect((await joinGame({}, form({ pin: "12", name: "Team" }))).field).toBe("pin");
    expect((await joinGame({}, form({ pin: "123456", name: "  " }))).field).toBe("name");
    expect((await joinGame({}, form({ pin: "123456", name: "x".repeat(31) }))).error).toContain("30 characters");
    expect((await joinGame({}, form({ pin: "123456", name: "!!!" }))).error).toContain("letters or numbers");
    expect(mocks.adminRpc).not.toHaveBeenCalled();
  });

  it("keeps what was typed so the form can refill", async () => {
    expect(await joinGame({}, form({ pin: "12 34", name: " Quiz " }))).toMatchObject({ pin: "1234", name: "Quiz" });
  });

  it("joins, sets the team cookie and goes to /play", async () => {
    mocks.adminRpc.mockResolvedValue({ data: [{ team_token: "tok" }], error: null });
    await expect(joinGame({}, form({ pin: "123 456", name: "Quizzy" }))).rejects.toThrow("REDIRECT:/play");
    expect(mocks.adminRpc).toHaveBeenCalledWith("join_game", expect.objectContaining({ game_pin: "123456", team_name: "Quizzy", client_ip: "203.0.113.9" }));
    expect(mocks.cookieStore.set).toHaveBeenCalledWith("tn_team", "tok", expect.objectContaining({ maxAge: 43200 }));
    expect(mocks.cookieStore.set).toHaveBeenCalledWith("tn_device", expect.any(String), expect.anything());
  });

  it("reuses an existing device key", async () => {
    mocks.cookieStore.get.mockReturnValue({ value: "device" });
    mocks.adminRpc.mockResolvedValue({ data: [{ team_token: "tok" }], error: null });
    await expect(joinGame({}, form({ pin: "123456", name: "Quizzy" }))).rejects.toThrow("REDIRECT");
    expect(mocks.cookieStore.set).not.toHaveBeenCalledWith("tn_device", expect.anything(), expect.anything());
  });

  it("maps database codes to messages on the right field", async () => {
    mocks.adminRpc.mockResolvedValueOnce({ data: [{ error_code: "TNP03" }], error: null });
    expect(await joinGame({}, form({ pin: "123456", name: "Dup" }))).toMatchObject({ field: "name", error: expect.stringContaining("already has that name") });
    mocks.adminRpc.mockResolvedValueOnce({ data: null, error: { code: "TNP02", message: "x" } });
    expect((await joinGame({}, form({ pin: "123456", name: "Team" }))).field).toBe("pin");
    mocks.adminRpc.mockResolvedValueOnce({ data: null, error: { code: "TNP01", message: "x" } });
    expect((await joinGame({}, form({ pin: "123456", name: "Team" }))).error).toContain("Too many attempts");
  });

  it("hides unknown errors behind a retry message and sets no cookie", async () => {
    mocks.adminRpc.mockResolvedValue({ data: null, error: { code: "XX000", message: "secret" } });
    const result = await joinGame({}, form({ pin: "123456", name: "Team" }));
    expect(result.error).toBe("You couldn’t join right now. Try again.");
    expect(mocks.cookieStore.set).not.toHaveBeenCalledWith("tn_team", expect.anything(), expect.anything());
  });
});

describe("rejoinTeam", () => {
  it("validates the PIN and the 5-character code (upper-cased)", async () => {
    expect((await rejoinTeam({}, form({ pin: "1", code: "ABCDE" }))).field).toBe("pin");
    expect((await rejoinTeam({}, form({ pin: "123456", code: "AB" }))).field).toBe("code");
    mocks.adminRpc.mockResolvedValue({ data: [{ team_token: "t" }], error: null });
    await expect(rejoinTeam({}, form({ pin: "123456", code: "ab-cde" }))).rejects.toThrow("REDIRECT:/play");
    expect(mocks.adminRpc).toHaveBeenCalledWith("rejoin_team", expect.objectContaining({ team_code: "ABCDE" }));
  });

  it("explains each refusal", async () => {
    mocks.adminRpc.mockResolvedValueOnce({ data: [{ error_code: "TNP02" }], error: null });
    expect((await rejoinTeam({}, form({ pin: "123456", code: "ABCDE" }))).field).toBe("code");
    mocks.adminRpc.mockResolvedValueOnce({ data: [{ error_code: "TNP09" }], error: null });
    expect((await rejoinTeam({}, form({ pin: "123456", code: "ABCDE" }))).error).toContain("already playing");
    mocks.adminRpc.mockResolvedValueOnce({ data: [{ error_code: "TNP01" }], error: null });
    expect((await rejoinTeam({}, form({ pin: "123456", code: "ABCDE" }))).error).toContain("Too many");
    mocks.adminRpc.mockResolvedValueOnce({ data: null, error: { code: "XX", message: "m" } });
    expect((await rejoinTeam({}, form({ pin: "123456", code: "ABCDE" }))).error).toContain("couldn’t rejoin");
  });
});

describe("submitAnswer", () => {
  const view = { current: [{ id: QUESTION, type: "button", text: "?", body: null, options: ["A", "B"], items: null, unit: null }] };

  it("says the game has ended without a team or view", async () => {
    mocks.teamToken.mockResolvedValue(null);
    expect((await submitAnswer(QUESTION, "A")).error).toBe("This game has ended.");
    mocks.teamToken.mockResolvedValue("t");
    mocks.loadPlayerView.mockResolvedValue(null);
    expect((await submitAnswer(QUESTION, "A")).error).toBe("This game has ended.");
  });

  it("refuses a question that isn't open and an answer that isn't an option", async () => {
    mocks.loadPlayerView.mockResolvedValue(view);
    expect((await submitAnswer("other", "A")).error).toContain("closed");
    expect((await submitAnswer(QUESTION, "Z")).error).toContain("Choose or type");
    expect((await submitAnswer(QUESTION, { evil: 1 })).error).toContain("Choose or type");
    expect(mocks.rpc).not.toHaveBeenCalled();
  });

  it("asks for a number on a range question", async () => {
    mocks.loadPlayerView.mockResolvedValue({ current: [{ ...view.current[0], type: "range", options: null }] });
    expect((await submitAnswer(QUESTION, "")).error).toBe("Enter a number.");
  });

  it("saves a valid answer with the team's token", async () => {
    mocks.loadPlayerView.mockResolvedValue(view);
    expect(await submitAnswer(QUESTION, "A")).toEqual({});
    expect(mocks.rpc).toHaveBeenCalledWith("submit_answer", { team_token: "token", answered_question_id: QUESTION, answer_payload: { value: "A" } });
  });

  it.each([
    ["TNP10", "Slow down"],
    ["TNP07", "Time’s up"],
    ["TNP08", "already locked"],
    ["TNP06", "closed"],
    ["XX000", "couldn’t be saved"],
  ])("maps %s", async (code, message) => {
    mocks.loadPlayerView.mockResolvedValue(view);
    mocks.rpc.mockResolvedValue({ data: null, error: { code, message: "x" } });
    expect((await submitAnswer(QUESTION, "A")).error).toContain(message);
  });
});

describe("flagMark", () => {
  it("needs a team and a real question id", async () => {
    expect((await flagMark("nope", "note")).error).toBe("This game has ended.");
    mocks.teamToken.mockResolvedValue(null);
    expect((await flagMark(QUESTION, "note")).error).toBe("This game has ended.");
  });

  it("rejects a non-string note and trims a long one to 300 characters", async () => {
    expect((await flagMark(QUESTION, 5 as never)).error).toContain("couldn’t be sent");
    await flagMark(QUESTION, "x".repeat(500));
    expect(mocks.rpc).toHaveBeenCalledWith("flag_mark", expect.objectContaining({ flag_note: "x".repeat(300) }));
  });

  it("reports rate limits and other failures", async () => {
    mocks.rpc.mockResolvedValueOnce({ data: null, error: { code: "TNP10", message: "x" } });
    expect((await flagMark(QUESTION, "n")).error).toContain("Slow down");
    mocks.rpc.mockResolvedValueOnce({ data: null, error: { code: "XX", message: "x" } });
    expect((await flagMark(QUESTION, "n")).error).toContain("couldn’t be sent");
  });
});

describe("leaveGame", () => {
  it("removes the team, forgets the phone and goes to /join", async () => {
    await expect(leaveGame()).rejects.toThrow("REDIRECT:/join");
    expect(mocks.rpc).toHaveBeenCalledWith("leave_game", { team_token: "token" });
    expect(mocks.cookieStore.delete).toHaveBeenCalledWith("tn_team");
  });

  it("still leaves with no token or when removal fails", async () => {
    mocks.teamToken.mockResolvedValue(null);
    await expect(leaveGame()).rejects.toThrow("REDIRECT:/join");
    expect(mocks.rpc).not.toHaveBeenCalled();
    expect(mocks.cookieStore.delete).toHaveBeenCalledWith("tn_team");
  });
});

describe("submitCheckin", () => {
  it("accepts only whole numbers 0 to 3", async () => {
    for (const bad of [-1, 4, 1.5, Number.NaN]) expect((await submitCheckin(bad)).error).toBe("Pick one of the answers.");
    expect(mocks.rpc).not.toHaveBeenCalled();
    expect(await submitCheckin(3)).toEqual({});
    expect(mocks.rpc).toHaveBeenCalledWith("submit_checkin", { team_token: "token", picked: 3 });
  });

  it("needs a team", async () => {
    mocks.teamToken.mockResolvedValue(null);
    expect((await submitCheckin(1)).error).toBe("This game has ended.");
  });

  it("maps database codes", async () => {
    mocks.rpc.mockResolvedValueOnce({ data: null, error: { code: "TNP10", message: "x" } });
    expect((await submitCheckin(1)).error).toContain("Slow down");
    mocks.rpc.mockResolvedValueOnce({ data: null, error: { code: "TNP11", message: "x" } });
    expect((await submitCheckin(1)).error).toContain("already answered");
    mocks.rpc.mockResolvedValueOnce({ data: null, error: { code: "TNP06", message: "x" } });
    expect((await submitCheckin(1)).error).toContain("closed");
    mocks.rpc.mockResolvedValueOnce({ data: null, error: { code: "XX", message: "x" } });
    expect((await submitCheckin(1)).error).toContain("couldn’t be sent");
  });
});
