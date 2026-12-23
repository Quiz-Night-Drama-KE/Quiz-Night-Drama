import { revalidatePath } from "next/cache";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { getHost } from "@/lib/auth/host";
import { SIGNED_OUT } from "@/lib/actions/common";
import { fakeSupabase, hasEq, type FakeQuery } from "@/lib/testing/fakeSupabase";

vi.mock("server-only", () => ({}));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("@/lib/auth/host", () => ({ getHost: vi.fn() }));
const getRunningGame = vi.fn();
vi.mock("../queries", () => ({ getRunningGame: () => getRunningGame() }));

const { startGame, newPin, removeTeam } = await import("./startActions");
const { advance, abandonGame, revealPlace } = await import("./gameActions");
const { addTime, showLeaderboard, showRoundResults } = await import("./leaderboardActions");
const { setMark, setPoints, settleDispute } = await import("./markActions");
const { closeGame } = await import("./closeActions");
const { getTeamCode, newTeamCode } = await import("./teamCodeActions");

const ORG = "00000000-0000-4000-8000-000000000001";
const NIGHT = "00000000-0000-4000-8000-000000000002";
const GAME = "00000000-0000-4000-8000-000000000003";
const TEAM = "00000000-0000-4000-8000-000000000004";
const QUESTION = "00000000-0000-4000-8000-000000000005";
const DISPUTE = "00000000-0000-4000-8000-000000000006";
const ROUND = "00000000-0000-4000-8000-000000000007";

type Respond = Parameters<typeof fakeSupabase>[0];

function signIn(respond?: Respond) {
  // By default a guarded game update finds its row, as when no other tab got there first.
  const fake = fakeSupabase((query) => respond?.(query) ?? (query.table === "games" && query.action === "update" ? { data: [{ id: GAME }] } : undefined));
  vi.mocked(getHost).mockResolvedValue({ supabase: fake.supabase, orgId: ORG, userId: "user-1", role: "owner", email: "host@example.com" } as never);
  return fake;
}

const runningGame = (overrides: Record<string, unknown> = {}) => ({ id: GAME, night_id: NIGHT, phase: "question", current_round: 0, shown: 1, marked_rounds: 0, pin: "123456", leaderboard_shown: true, ...overrides });
const isGameLoad = (query: FakeQuery) => query.table === "games" && query.action === "select";
const writes = (queries: FakeQuery[], table: string, action: FakeQuery["action"]) => queries.filter((query) => query.table === table && query.action === action);

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(getHost).mockResolvedValue(null);
});

describe("startGame", () => {
  it("rejects a malformed night id before checking the session", async () => {
    expect(await startGame("nope")).toEqual({ error: "That quiz night couldn’t be found." });
    expect(getHost).not.toHaveBeenCalled();
  });

  it("asks a signed-out host to login", async () => {
    expect(await startGame(NIGHT)).toEqual({ error: SIGNED_OUT });
  });

  it("won't start a night with questions still to review", async () => {
    signIn((query) => (query.table === "nights" ? { data: { id: NIGHT, org_id: ORG, status: "draft", rounds: [], questions: [{ status: "pending" }] } } : undefined));
    expect(await startGame(NIGHT)).toEqual({ error: "Review every question before making the night live." });
  });

  it("freezes the night's questions into a new game and marks the night live", async () => {
    const night = {
      id: NIGHT,
      org_id: ORG,
      status: "draft",
      rounds: [{ id: ROUND, position: 0, topic: "Kenya" }],
      questions: [{ id: QUESTION, round_id: ROUND, position: 0, created_at: "2026-01-01", status: "approved" }],
    };
    const { queries } = signIn((query) => {
      if (query.table === "nights" && query.action === "select") return { data: night };
      if (query.table === "games" && query.action === "insert") return { data: { id: GAME } };
    });
    expect(await startGame(NIGHT)).toEqual({});
    expect(writes(queries, "games", "insert")[0].payload).toMatchObject({ org_id: ORG, night_id: NIGHT, pin: expect.stringMatching(/^\d{6}$/) });
    expect(writes(queries, "game_questions", "insert")[0].payload).toEqual([{ game_id: GAME, question_id: QUESTION, org_id: ORG, round_number: 0, round_topic: "Kenya", position: 0, points_multiplier: 1 }]);
    expect(writes(queries, "nights", "update")[0].payload).toEqual({ status: "live" });
    expect(revalidatePath).toHaveBeenCalledWith("/nights");
  });

  it("freezes the night's check-ins onto the game: a round's own, skipping empty rounds, or none when they're off", async () => {
    const custom = { question: "Coffee count?", answers: ["0", "1", "2", "Lost count"] };
    const night = (tone: string) => ({
      id: NIGHT,
      org_id: ORG,
      status: "draft",
      checkin_tone: tone,
      rounds: [
        { id: "00000000-0000-4000-8000-0000000000e1", position: 0, topic: "Empty", checkin: null },
        { id: ROUND, position: 1, topic: "Kenya", checkin: custom },
      ],
      questions: [{ id: QUESTION, round_id: ROUND, position: 0, created_at: "2026-01-01", status: "approved" }],
    });
    for (const [tone, expected] of [["workplace", [custom]], ["none", [null]]] as const) {
      const { queries } = signIn((query) => {
        if (query.table === "nights" && query.action === "select") return { data: night(tone) };
        if (query.table === "games" && query.action === "insert") return { data: { id: GAME } };
      });
      expect(await startGame(NIGHT)).toEqual({});
      expect(writes(queries, "games", "insert")[0].payload).toMatchObject({ checkins: expected });
    }
  });

  it("uses the seconds per question chosen when going live, and the night's own when none is given", async () => {
    const night = {
      id: NIGHT,
      org_id: ORG,
      status: "draft",
      question_seconds: 20,
      rounds: [{ id: ROUND, position: 0, topic: "Kenya" }],
      questions: [{ id: QUESTION, round_id: ROUND, position: 0, created_at: "2026-01-01", status: "approved" }],
    };
    const { queries } = signIn((query) => {
      if (query.table === "nights" && query.action === "select") return { data: night };
      if (query.table === "games" && query.action === "insert") return { data: { id: GAME } };
    });
    expect(await startGame(NIGHT, { questionSeconds: "45" })).toEqual({});
    expect(writes(queries, "games", "insert")[0].payload).toMatchObject({ question_seconds: 45 });
    expect(await startGame(NIGHT, {})).toEqual({});
    expect(writes(queries, "games", "insert")[1].payload).toMatchObject({ question_seconds: 20 });
  });

  it("refuses seconds per question outside 5 to 300", async () => {
    expect(await startGame(NIGHT, { questionSeconds: "3" })).toEqual({ error: "Give teams at least 5 seconds." });
  });

  it("doubles the night's last scored question when the host turned on the final bonus", async () => {
    const LAST = "00000000-0000-4000-8000-0000000000a1";
    const SLIDE = "00000000-0000-4000-8000-0000000000a2";
    const night = {
      id: NIGHT,
      org_id: ORG,
      status: "draft",
      final_bonus: true,
      rounds: [{ id: ROUND, position: 0, topic: "Kenya" }],
      questions: [
        { id: QUESTION, round_id: ROUND, position: 0, created_at: "2026-01-01", status: "approved", type: "button" },
        { id: LAST, round_id: ROUND, position: 1, created_at: "2026-01-01", status: "approved", type: "typeanswer" },
        { id: SLIDE, round_id: ROUND, position: 2, created_at: "2026-01-01", status: "approved", type: "info" },
      ],
    };
    const { queries } = signIn((query) => {
      if (query.table === "nights" && query.action === "select") return { data: night };
      if (query.table === "games" && query.action === "insert") return { data: { id: GAME } };
    });
    expect(await startGame(NIGHT)).toEqual({});
    expect(writes(queries, "games", "insert")[0].payload).toMatchObject({ final_bonus: true });
    const slots = writes(queries, "game_questions", "insert")[0].payload as { question_id: string; points_multiplier: number }[];
    expect(slots.map((slot) => [slot.question_id, slot.points_multiplier])).toEqual([[QUESTION, 1], [LAST, 2], [SLIDE, 1]]);
  });

  it("saves the host's team limits on the new game, with blanks as no limit", async () => {
    const night = {
      id: NIGHT,
      org_id: ORG,
      status: "draft",
      rounds: [{ id: ROUND, position: 0, topic: "Kenya" }],
      questions: [{ id: QUESTION, round_id: ROUND, position: 0, created_at: "2026-01-01", status: "approved" }],
    };
    const { queries } = signIn((query) => {
      if (query.table === "nights" && query.action === "select") return { data: night };
      if (query.table === "games" && query.action === "insert") return { data: { id: GAME } };
    });
    expect(await startGame(NIGHT, { maxTeams: "12", playersPerTeam: "" })).toEqual({});
    expect(writes(queries, "games", "insert")[0].payload).toMatchObject({ max_teams: 12, players_per_team: null });
  });

  it("rejects team limits out of range before touching the database", async () => {
    const { queries } = signIn();
    expect(await startGame(NIGHT, { maxTeams: "0" })).toEqual({ error: "Enter a number of teams from 1 to 100, or leave it blank." });
    expect(await startGame(NIGHT, { playersPerTeam: "50" })).toEqual({ error: "Enter players per team from 1 to 20, or leave it blank." });
    expect(queries).toHaveLength(0);
  });
});

describe("newPin", () => {
  it("asks a signed-out host to login", async () => {
    expect(await newPin(GAME)).toEqual({ error: SIGNED_OUT });
  });

  it("rejects a game that isn't running", async () => {
    signIn();
    expect(await newPin("nope")).toEqual({ error: "That game isn’t running." });
    expect(await newPin(GAME)).toEqual({ error: "That game isn’t running." });
  });

  it("sets a different PIN", async () => {
    const { queries } = signIn((query) => (isGameLoad(query) ? { data: runningGame() } : undefined));
    expect(await newPin(GAME)).toEqual({});
    const update = writes(queries, "games", "update")[0];
    expect(update.payload).toEqual({ pin: expect.stringMatching(/^\d{6}$/) });
    expect((update.payload as { pin: string }).pin).not.toBe("123456");
  });
});

describe("removeTeam", () => {
  it("returns an error for malformed ids instead of throwing", async () => {
    expect(await removeTeam("nope", TEAM)).toEqual({ error: "That team couldn’t be found." });
    expect(await removeTeam(GAME, "nope")).toEqual({ error: "That team couldn’t be found." });
  });

  it("asks a signed-out host to login", async () => {
    expect(await removeTeam(GAME, TEAM)).toEqual({ error: SIGNED_OUT });
  });

  it("deletes the team from that game only", async () => {
    const { queries } = signIn();
    expect(await removeTeam(GAME, TEAM)).toEqual({});
    const remove = writes(queries, "teams", "delete")[0];
    expect(hasEq(remove, "id", TEAM) && hasEq(remove, "game_id", GAME)).toBe(true);
  });
});

describe("advance", () => {
  it("rejects malformed ids and unknown steps", async () => {
    expect(await advance("nope", "revealNext")).toEqual({ error: "That game isn’t running." });
    expect(await advance(GAME, "jump" as never)).toEqual({ error: "That game isn’t running." });
    expect(getHost).not.toHaveBeenCalled();
  });

  it("asks a signed-out host to login", async () => {
    expect(await advance(GAME, "revealNext")).toEqual({ error: SIGNED_OUT });
  });

  it("passes on the state machine's refusal", async () => {
    signIn((query) => (isGameLoad(query) ? { data: runningGame({ phase: "lobby" }) } : undefined));
    expect(await advance(GAME, "finish")).toEqual({ error: "Mark this round first." });
  });

  it("reveals the next question, guarded against double-clicks", async () => {
    const { queries } = signIn((query) => {
      if (isGameLoad(query)) return { data: runningGame() };
      if (query.table === "game_questions") return { data: [0, 1, 2].map((position) => ({ question_id: QUESTION, round_number: 0, position })) };
    });
    expect(await advance(GAME, "revealNext")).toEqual({});
    const update = writes(queries, "games", "update")[0];
    expect(update.payload).toMatchObject({ phase: "question", shown: 2 });
    expect(hasEq(update, "shown", 1) && hasEq(update, "phase", "question")).toBe(true);
  });

  it("won't move on before the host reveals the answer", async () => {
    const { queries } = signIn((query) => {
      if (isGameLoad(query)) return { data: runningGame({ revealed_at: new Date().toISOString(), question_seconds: 30, leaderboard_shown: false }) };
      if (query.table === "game_questions") return { data: [0, 1, 2].map((position) => ({ question_id: QUESTION, round_number: 0, position })) };
      if (query.table === "questions") return { data: { type: "button" } };
    });
    expect(await advance(GAME, "revealNext")).toEqual({ error: "Reveal the answer first." });
    expect(writes(queries, "games", "update")).toHaveLength(0);
  });

  it("moves on early after the host has shown the leaderboard", async () => {
    const { queries } = signIn((query) => {
      if (isGameLoad(query)) return { data: { ...runningGame(), revealed_at: new Date().toISOString(), question_seconds: 30, leaderboard_shown: true } };
      if (query.table === "game_questions") return { data: [0, 1, 2].map((position) => ({ question_id: QUESTION, round_number: 0, position })) };
    });
    expect(await advance(GAME, "revealNext")).toEqual({});
    expect(writes(queries, "games", "update")[0].payload).toMatchObject({ phase: "question", shown: 2 });
  });

  it("waits for the reveal even after the clock runs out, but moves straight on from an info slide", async () => {
    const expired = new Date(Date.now() - 31_000).toISOString();
    signIn((query) => {
      if (isGameLoad(query)) return { data: runningGame({ revealed_at: expired, question_seconds: 30, leaderboard_shown: false }) };
      if (query.table === "game_questions") return { data: [0, 1, 2].map((position) => ({ question_id: QUESTION, round_number: 0, position })) };
      if (query.table === "questions") return { data: { type: "typeanswer" } };
    });
    expect(await advance(GAME, "revealNext")).toEqual({ error: "Reveal the answer first." });
    signIn((query) => {
      if (isGameLoad(query)) return { data: runningGame({ revealed_at: new Date().toISOString(), question_seconds: 30, leaderboard_shown: false }) };
      if (query.table === "game_questions") return { data: [0, 1, 2].map((position) => ({ question_id: QUESTION, round_number: 0, position })) };
      if (query.table === "questions") return { data: { type: "info" } };
    });
    expect(await advance(GAME, "revealNext")).toEqual({});
  });

  it("starts the question clock when a question is revealed", async () => {
    const { queries } = signIn((query) => {
      if (isGameLoad(query)) return { data: runningGame() };
      if (query.table === "game_questions") return { data: [0, 1, 2].map((position) => ({ question_id: QUESTION, round_number: 0, position })) };
    });
    const before = Date.now();
    await advance(GAME, "revealNext");
    const { revealed_at } = writes(queries, "games", "update")[0].payload as { revealed_at: string };
    expect(new Date(revealed_at).getTime()).toBeGreaterThanOrEqual(before);
  });

  it("leaves the clock alone when the round ends", async () => {
    const { queries } = signIn((query) => {
      if (isGameLoad(query)) return { data: runningGame() };
      if (query.table === "game_questions") return { data: [{ question_id: QUESTION, round_number: 0, position: 0 }] };
      if (query.table === "questions") return { data: [] };
      if (query.table === "answers" && query.action === "select") return { data: [] };
    });
    await advance(GAME, "endRound");
    expect(writes(queries, "games", "update")[0].payload).not.toHaveProperty("revealed_at");
  });

  it("marks the round automatically when it ends", async () => {
    const { queries, rpc } = signIn((query) => {
      if (isGameLoad(query)) return { data: runningGame() };
      if (query.table === "game_questions") return { data: [{ question_id: QUESTION, round_number: 0, position: 0 }] };
      if (query.table === "questions") return { data: [{ id: QUESTION, type: "typeanswer", text: "Capital?", body: null, options: null, answer: { value: "Nairobi", alts: [] } }] };
      if (query.table === "answers" && query.action === "select") return { data: [{ team_id: TEAM, question_id: QUESTION, payload: { value: "nairobi" } }] };
    });
    expect(await advance(GAME, "endRound")).toEqual({});
    expect(rpc).toHaveBeenCalledTimes(1);
    expect(rpc).toHaveBeenCalledWith("host_mark_answers", {
      target_game_id: GAME,
      marks: [{ team_id: TEAM, question_id: QUESTION, auto_correct: true, auto_points: null, is_close_match: false }],
    });
    expect(writes(queries, "games", "update")[0].payload).toMatchObject({ phase: "marking", marked_rounds: 1 });
  });
  it("marks a music answer with its points, 1 per part", async () => {
    const { queries, rpc } = signIn((query) => {
      if (isGameLoad(query)) return { data: runningGame() };
      if (query.table === "game_questions") return { data: [{ question_id: QUESTION, round_number: 0, position: 0 }] };
      if (query.table === "questions") return { data: [{ id: QUESTION, type: "music", text: "Name the song and the artist", body: null, options: null, answer: { clip: { videoId: "dQw4w9WgXcQ", start: 0, duration: 8 }, song: { answer: "Unbwogable", alts: [] }, artist: { answer: "Gidi Gidi Maji Maji", alts: [] } } }] };
      if (query.table === "answers" && query.action === "select") return { data: [{ team_id: TEAM, question_id: QUESTION, payload: { value: ["Unbwogable", "Sauti Sol"] } }] };
    });
    expect(await advance(GAME, "endRound")).toEqual({});
    expect(rpc).toHaveBeenCalledWith("host_mark_answers", {
      target_game_id: GAME,
      marks: [{ team_id: TEAM, question_id: QUESTION, auto_correct: false, auto_points: 1, is_close_match: false }],
    });
    expect(writes(queries, "games", "update")[0].payload).toMatchObject({ phase: "marking", marked_rounds: 1 });
  });

  it("tells a second tab the round has already ended, without redoing the marks", async () => {
    const { queries, rpc } = signIn((query) => {
      if (isGameLoad(query)) return { data: runningGame() };
      if (query.table === "game_questions") return { data: [{ question_id: QUESTION, round_number: 0, position: 0 }] };
      // The other tab moved the game on first, so the guarded update matches no row.
      if (query.table === "games" && query.action === "update") return { data: [] };
    });
    expect(await advance(GAME, "endRound")).toEqual({ error: "The game has already moved on, maybe from another tab." });
    expect(writes(queries, "game_questions", "delete")).toHaveLength(0);
    expect(rpc).not.toHaveBeenCalled();
  });

  it("puts the round back when its answers can't be marked, so it can be ended again", async () => {
    const { queries, rpc } = signIn((query) => {
      if (isGameLoad(query)) return { data: runningGame() };
      if (query.table === "game_questions") return { data: [{ question_id: QUESTION, round_number: 0, position: 0 }] };
      if (query.table === "questions") return { data: [{ id: QUESTION, type: "typeanswer", text: "Capital?", body: null, options: null, answer: { value: "Nairobi", alts: [] } }] };
      if (query.table === "answers" && query.action === "select") return { data: [{ team_id: TEAM, question_id: QUESTION, payload: { value: "nairobi" } }] };
    });
    rpc.mockResolvedValue({ data: null, error: { message: "timeout" } });
    expect(await advance(GAME, "endRound")).toEqual({ error: "Some answers couldn’t be marked. Try again." });
    const [claim, undo] = writes(queries, "games", "update");
    expect(claim.payload).toMatchObject({ phase: "marking" });
    expect(undo.payload).toMatchObject({ phase: "question", current_round: 0, shown: 1, marked_rounds: 0 });
    expect(hasEq(undo, "phase", "marking")).toBe(true);
  });

  it("reads answers a page at a time, past the 1000 one request returns", async () => {
    const answer = (index: number) => ({ team_id: `team-${String(index).padStart(4, "0")}`, question_id: QUESTION, payload: { value: "nairobi" } });
    const { queries, rpc } = signIn((query) => {
      if (isGameLoad(query)) return { data: runningGame() };
      if (query.table === "game_questions") return { data: [{ question_id: QUESTION, round_number: 0, position: 0 }] };
      if (query.table === "questions") return { data: [{ id: QUESTION, type: "typeanswer", text: "Capital?", body: null, options: null, answer: { value: "Nairobi", alts: [] } }] };
      if (query.table === "answers" && query.action === "select") {
        const [, from] = query.filters.find(([method]) => method === "range") as [string, number, number];
        return { data: Array.from({ length: from === 0 ? 1000 : 200 }, (_, index) => answer(from + index)) };
      }
    });
    expect(await advance(GAME, "endRound")).toEqual({});
    expect(writes(queries, "answers", "select")).toHaveLength(2);
    expect(rpc).toHaveBeenCalledTimes(1);
    expect((rpc.mock.calls[0][1] as { marks: unknown[] }).marks).toHaveLength(1200);
  });
});

describe("showLeaderboard", () => {
  it("won't show it early while a team still needs time to answer", async () => {
    const { queries } = signIn((query) => {
      if (isGameLoad(query)) return { data: { ...runningGame(), revealed_at: new Date().toISOString(), question_seconds: 30 } };
      if (query.table === "game_questions") return { data: { question_id: QUESTION, points_multiplier: 1 } };
      if (query.table === "teams") return { data: [{ id: TEAM }] };
      if (query.table === "answers" && query.action === "select") return { data: [] };
    });
    expect(await showLeaderboard(GAME)).toEqual({ error: "Wait for every team to answer, or let the timer run out." });
    expect(writes(queries, "games", "update")).toHaveLength(0);
  });

  it("shows the leaderboard early when every team has answered", async () => {
    const started = new Date(Date.now() - 5_000).toISOString();
    const { rpc } = signIn((query) => {
      if (isGameLoad(query)) return { data: { ...runningGame(), revealed_at: started, question_seconds: 30 } };
      if (query.table === "game_questions") return { data: { question_id: QUESTION, points_multiplier: 1 } };
      if (query.table === "teams") return { data: [{ id: TEAM }] };
      if (query.table === "answers" && query.action === "select") return { data: [{ team_id: TEAM, question_id: QUESTION, payload: { value: "Nairobi" } }] };
      if (query.table === "questions") return { data: [{ id: QUESTION, type: "typeanswer", text: "Capital?", body: null, options: null, answer: { value: "Nairobi", alts: [] } }] };
    });
    rpc.mockResolvedValue({ data: true, error: null });
    expect(await showLeaderboard(GAME)).toEqual({});
    expect(rpc).toHaveBeenCalledWith("host_show_leaderboard_early", {
      target_game_id: GAME,
      target_question_id: QUESTION,
      target_shown: 1,
      target_results: {},
    });
  });

  it("shows the leaderboard after the timer expires without requiring every team to answer", async () => {
    const expired = new Date(Date.now() - 31_000).toISOString();
    const { queries, rpc } = signIn((query) => {
      if (isGameLoad(query)) return { data: { ...runningGame(), revealed_at: expired, question_seconds: 30 } };
      if (query.table === "game_questions") return { data: { question_id: QUESTION, points_multiplier: 1 } };
    });
    expect(await showLeaderboard(GAME)).toEqual({});
    expect(writes(queries, "games", "update")[0].payload).toMatchObject({ leaderboard_shown: true });
    expect(rpc).not.toHaveBeenCalled();
  });

  it("marks the question, doubling a bonus question's points, then puts the leaderboard on screen", async () => {
    const expired = new Date(Date.now() - 31_000).toISOString();
    const { queries, rpc } = signIn((query) => {
      if (isGameLoad(query)) return { data: { ...runningGame(), revealed_at: expired, question_seconds: 30 } };
      if (query.table === "game_questions") return { data: { question_id: QUESTION, points_multiplier: 2 } };
      if (query.table === "questions") return { data: [{ id: QUESTION, type: "typeanswer", text: "Capital?", body: null, options: null, answer: { value: "Nairobi", alts: [] } }] };
      if (query.table === "answers" && query.action === "select") return { data: [{ team_id: TEAM, question_id: QUESTION, payload: { value: "Nairobi" } }] };
    });
    expect(await showLeaderboard(GAME)).toEqual({});
    expect(rpc).toHaveBeenCalledWith("host_mark_answers", {
      target_game_id: GAME,
      marks: [{ team_id: TEAM, question_id: QUESTION, auto_correct: true, auto_points: 2, is_close_match: false }],
    });
    expect(writes(queries, "games", "update")[0].payload).toEqual({ leaderboard_shown: true, question_results: {} });
  });
});

describe("showRoundResults", () => {
  it("only reveals a marked round", async () => {
    signIn((query) => (isGameLoad(query) ? { data: runningGame({ phase: "question" }) } : undefined));
    expect(await showRoundResults(GAME)).toEqual({ error: "There’s no marked round to reveal." });
  });

  it("swaps the check-in for the round's results, from the round it was checked against", async () => {
    const { queries } = signIn((query) => (isGameLoad(query) ? { data: runningGame({ phase: "marking", leaderboard_shown: false }) } : undefined));
    expect(await showRoundResults(GAME)).toEqual({});
    const update = writes(queries, "games", "update")[0];
    expect(update.payload).toEqual({ leaderboard_shown: true });
    expect(hasEq(update, "phase", "marking") && hasEq(update, "current_round", 0)).toBe(true);
  });

  it("does nothing when the results are already up", async () => {
    const { queries } = signIn((query) => (isGameLoad(query) ? { data: runningGame({ phase: "marking", leaderboard_shown: true }) } : undefined));
    expect(await showRoundResults(GAME)).toEqual({});
    expect(writes(queries, "games", "update")).toHaveLength(0);
  });
});

describe("addTime", () => {
  it("gives the open question 15 more seconds", async () => {
    const { queries } = signIn((query) => {
      if (isGameLoad(query)) return { data: { ...runningGame(), extra_seconds: 15, leaderboard_shown: false } };
    });
    expect(await addTime(GAME)).toEqual({});
    expect(writes(queries, "games", "update")[0].payload).toEqual({ extra_seconds: 30 });
  });

  it("stops at two minutes extra, and not once the leaderboard is up", async () => {
    signIn((query) => {
      if (isGameLoad(query)) return { data: { ...runningGame(), extra_seconds: 120, leaderboard_shown: false } };
    });
    expect(await addTime(GAME)).toEqual({ error: "That’s the most extra time for one question." });
    signIn((query) => {
      if (isGameLoad(query)) return { data: { ...runningGame(), extra_seconds: 0, leaderboard_shown: true } };
    });
    expect(await addTime(GAME)).toEqual({ error: "There’s no open question to give more time." });
  });
});

describe("revealPlace", () => {
  it("rejects a malformed id and a signed-out host", async () => {
    expect(await revealPlace("nope", 3)).toEqual({ error: "That game isn’t running." });
    expect(await revealPlace(GAME, 3)).toEqual({ error: SIGNED_OUT });
  });

  it("won't reveal before the break or while flags are open", async () => {
    signIn((query) => (isGameLoad(query) ? { data: runningGame({ phase: "marking" }) } : undefined));
    expect(await revealPlace(GAME, 3)).toEqual({ error: "Finish the quiz before revealing the winners." });
    signIn((query) => {
      if (isGameLoad(query)) return { data: runningGame({ phase: "final", reveal_step: null }) };
      if (query.table === "disputes") return { count: 1 };
    });
    expect(await revealPlace(GAME, 3)).toEqual({ error: "Settle every flagged mark before revealing the winners." });
  });

  it("shows the next place, guarded against double-clicks", async () => {
    const { queries } = signIn((query) => (isGameLoad(query) ? { data: runningGame({ phase: "final", reveal_step: 3 }) } : undefined));
    expect(await revealPlace(GAME, 1)).toEqual({ error: "Reveal the places in order, ending with the winner." });
    expect(await revealPlace(GAME, 2)).toEqual({});
    const update = writes(queries, "games", "update")[0];
    expect(update.payload).toEqual({ reveal_step: 2 });
    expect(hasEq(update, "reveal_step", 3) && hasEq(update, "phase", "final")).toBe(true);
  });
});

describe("abandonGame", () => {
  it("rejects a malformed id and a signed-out host", async () => {
    expect(await abandonGame("nope")).toEqual({ error: "That game isn’t running." });
    expect(await abandonGame(GAME)).toEqual({ error: SIGNED_OUT });
  });

  it("closes the game and returns the night to drafts", async () => {
    const { queries } = signIn((query) => (isGameLoad(query) ? { data: runningGame() } : undefined));
    expect(await abandonGame(GAME)).toEqual({});
    expect(writes(queries, "games", "update")[0].payload).toMatchObject({ phase: "closed" });
    expect(writes(queries, "nights", "update")[0].payload).toEqual({ status: "draft" });
  });
});

describe("setPoints", () => {
  it("refuses points a question can't have", async () => {
    expect(await setPoints(GAME, TEAM, QUESTION, 3, 2)).toEqual({ error: "Those points aren’t possible for this question." });
    expect(await setPoints(GAME, TEAM, QUESTION, 1.5, 2)).toEqual({ error: "Those points aren’t possible for this question." });
  });

  it("saves the host's points, counting full points as right", async () => {
    const { queries } = signIn((query) => {
      if (isGameLoad(query)) return { data: runningGame() };
      if (query.table === "teams") return { data: { org_id: ORG } };
      if (query.table === "answers" && query.action === "update") return { data: [{ team_id: TEAM }] };
    });
    expect(await setPoints(GAME, TEAM, QUESTION, 1, 2)).toEqual({});
    expect(writes(queries, "answers", "update")[0].payload).toEqual({ override: false, override_points: 1 });
    expect(await setPoints(GAME, TEAM, QUESTION, 2, 2)).toEqual({});
    expect(writes(queries, "answers", "update")[1].payload).toEqual({ override: true, override_points: 2 });
  });
});

describe("setMark", () => {
  it("rejects malformed ids and a signed-out host", async () => {
    expect(await setMark(GAME, "nope", QUESTION, true)).toEqual({ error: "That answer couldn’t be found." });
    expect(await setMark(GAME, TEAM, QUESTION, true)).toEqual({ error: SIGNED_OUT });
  });

  it("rejects a team from another game", async () => {
    signIn((query) => (isGameLoad(query) ? { data: runningGame() } : undefined));
    expect(await setMark(GAME, TEAM, QUESTION, true)).toEqual({ error: "That team couldn’t be found." });
  });

  it("overrides the answer, scoped to the game", async () => {
    const { queries } = signIn((query) => {
      if (isGameLoad(query)) return { data: runningGame() };
      if (query.table === "teams") return { data: { org_id: ORG } };
      if (query.table === "answers" && query.action === "update") return { data: [{ team_id: TEAM }] };
    });
    expect(await setMark(GAME, TEAM, QUESTION, false)).toEqual({});
    const update = writes(queries, "answers", "update")[0];
    expect(update.payload).toEqual({ override: false, override_points: null });
    expect(hasEq(update, "game_id", GAME) && hasEq(update, "team_id", TEAM) && hasEq(update, "question_id", QUESTION)).toBe(true);
    expect(writes(queries, "answers", "insert")).toHaveLength(0);
  });

  it("records a blank answer when the team left it empty", async () => {
    const { queries } = signIn((query) => {
      if (isGameLoad(query)) return { data: runningGame() };
      if (query.table === "teams") return { data: { org_id: ORG } };
      if (query.table === "answers" && query.action === "update") return { data: [] };
    });
    expect(await setMark(GAME, TEAM, QUESTION, true)).toEqual({});
    expect(writes(queries, "answers", "insert")[0].payload).toMatchObject({ game_id: GAME, team_id: TEAM, payload: { value: "" }, override: true });
  });
});

describe("settleDispute", () => {
  it("rejects malformed input and a signed-out host", async () => {
    expect(await settleDispute("nope", "kept", "", false)).toEqual({ error: "That flag couldn’t be found." });
    expect(await settleDispute(DISPUTE, "maybe" as never, "", false)).toEqual({ error: "That flag couldn’t be found." });
    expect(await settleDispute(DISPUTE, "kept", "", false)).toEqual({ error: SIGNED_OUT });
  });

  it("won't settle a flag twice", async () => {
    signIn((query) => (query.table === "disputes" ? { data: { id: DISPUTE, status: "kept" } } : undefined));
    expect(await settleDispute(DISPUTE, "kept", "", false)).toEqual({ error: "That flag has already been settled." });
  });

  it("keeps the mark and saves a trimmed reply", async () => {
    const { queries } = signIn((query) => (query.table === "disputes" && query.action === "select" ? { data: { id: DISPUTE, game_id: GAME, team_id: TEAM, question_id: QUESTION, status: "open" } } : undefined));
    expect(await settleDispute(DISPUTE, "kept", "  Spelling counts  ", false)).toEqual({});
    expect(writes(queries, "disputes", "update")[0].payload).toMatchObject({ status: "kept", reply: "Spelling counts" });
    expect(writes(queries, "answers", "update")).toHaveLength(0);
  });
});

describe("closeGame", () => {
  it("rejects a malformed id and a signed-out host", async () => {
    expect(await closeGame("nope")).toEqual({ error: "That game isn’t running." });
    expect(await closeGame(GAME)).toEqual({ error: SIGNED_OUT });
  });

  it("won't close before the final phase or with open flags", async () => {
    signIn((query) => (isGameLoad(query) ? { data: runningGame() } : undefined));
    expect(await closeGame(GAME)).toEqual({ error: "Finish the quiz before closing the night." });
    signIn((query) => {
      if (isGameLoad(query)) return { data: runningGame({ phase: "final" }) };
      if (query.table === "disputes") return { count: 1 };
    });
    expect(await closeGame(GAME)).toEqual({ error: "Settle every flagged mark before closing the night." });
  });

  it("records question use and difficulty, then closes the night", async () => {
    const { queries } = signIn((query) => {
      if (isGameLoad(query)) return { data: runningGame({ phase: "final" }) };
      if (query.table === "disputes") return { count: 0 };
      if (query.table === "game_questions") return { data: [{ question_id: QUESTION, org_id: ORG }] };
      if (query.table === "teams") return { data: [{ id: TEAM }, { id: "other-team" }] };
      if (query.table === "answers") return { data: [{ question_id: QUESTION, auto_correct: true, override: null }] };
      if (query.table === "nights" && query.action === "select") return { data: { id: NIGHT, venue: " The Alchemist ", night_date: "2026-11-20" } };
      if (query.table === "questions" && query.action === "select") return { data: [{ id: QUESTION, type: "typeanswer", times_played: 4, times_correct: 1 }] };
    });
    expect(await closeGame(GAME)).toEqual({});
    expect(writes(queries, "question_uses", "upsert")[0].payload).toEqual([expect.objectContaining({ question_id: QUESTION, night_id: NIGHT, venue_key: "the alchemist" })]);
    expect(writes(queries, "questions", "update")[0].payload).toEqual({ times_played: 6, times_correct: 2 });
    expect(writes(queries, "nights", "update")[0].payload).toEqual({ status: "played" });
    expect(writes(queries, "games", "update")[0].payload).toMatchObject({ phase: "closed" });
  });
});

describe("team codes", () => {
  it("rejects a malformed id and a signed-out host", async () => {
    expect(await getTeamCode("nope")).toEqual({ error: "That team’s code couldn’t be found. Refresh and try again." });
    expect(await getTeamCode(TEAM)).toEqual({ error: SIGNED_OUT });
    expect(await newTeamCode(TEAM)).toEqual({ error: SIGNED_OUT });
  });

  it("reads a team's code through the guarded database function", async () => {
    const { rpc } = signIn();
    rpc.mockResolvedValueOnce({ data: "K7Q2M", error: null });
    expect(await getTeamCode(TEAM)).toEqual({ code: "K7Q2M" });
    expect(rpc).toHaveBeenCalledWith("host_team_code", { target_team_id: TEAM });
  });

  it("says so when the team isn't the host's or the game is over", async () => {
    signIn();
    expect(await getTeamCode(TEAM)).toEqual({ error: "That team’s code couldn’t be found. Refresh and try again." });
  });

  it("makes a new code", async () => {
    const { rpc } = signIn();
    rpc.mockResolvedValueOnce({ data: "ZX3PQ", error: null });
    expect(await newTeamCode(TEAM)).toEqual({ code: "ZX3PQ" });
    expect(rpc).toHaveBeenCalledWith("host_new_team_code", { target_team_id: TEAM });
  });
});
