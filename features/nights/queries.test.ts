import { beforeEach, describe, expect, it, vi } from "vitest";
import { fakeSupabase } from "@/lib/testing/fakeSupabase";
import { getHost } from "@/lib/auth/host";

vi.mock("server-only", () => ({}));
vi.mock("next/server", () => ({ connection: vi.fn(async () => {}) }));
vi.mock("@/lib/auth/host", () => ({ getHost: vi.fn() }));

const { listPastNights, listTopics } = await import("./queries");

const ORG = "00000000-0000-4000-8000-000000000001";
const row = (id: string, over: Record<string, unknown> = {}) => ({
  id,
  title: `Night ${id}`,
  venue: "The Arc",
  night_date: "2026-11-20",
  status: "played",
  question_count: 40,
  times_played: 200,
  times_correct: 110,
  total_count: 25,
  ...over,
});

function signIn(pages: unknown[][]) {
  const fake = fakeSupabase();
  for (const data of pages) fake.rpc.mockResolvedValueOnce({ data, error: null });
  vi.mocked(getHost).mockResolvedValue({ supabase: fake.supabase, orgId: ORG } as never);
  return fake;
}

beforeEach(() => vi.clearAllMocks());

describe("listPastNights", () => {
  it("asks the database for one page with the filters, and turns its sums into counts and percent right", async () => {
    const fake = signIn([[row("a"), row("b", { times_played: 0, times_correct: 0 })]]);
    const result = await listPastNights({ query: " arc ", venue: "The Arc", dates: { from: "2026-01-01" } }, 2);
    expect(fake.rpc).toHaveBeenCalledWith("past_night_summaries", {
      summary_org_id: ORG,
      search_text: "arc",
      venue_name: "The Arc",
      without_venue: false,
      from_date: "2026-01-01",
      to_date: null,
      page_limit: 10,
      page_offset: 10,
    });
    expect(result.total).toBe(25);
    expect(result.pageCount).toBe(3);
    expect(result.items.map((night) => [night.questionCount, night.percentCorrect])).toEqual([
      [40, 55],
      [40, null],
    ]);
  });

  it("filters to nights with no venue", async () => {
    const fake = signIn([[]]);
    await listPastNights({ query: "", venue: "__none", dates: {} }, 1);
    expect(fake.rpc).toHaveBeenCalledWith("past_night_summaries", expect.objectContaining({ venue_name: null, without_venue: true, search_text: null }));
  });

  it("falls back to the first page when the page asked for is past the end", async () => {
    const fake = signIn([[], [row("a")]]);
    const result = await listPastNights({ query: "", dates: {} }, 9);
    expect(fake.rpc).toHaveBeenCalledTimes(2);
    expect(fake.rpc).toHaveBeenLastCalledWith("past_night_summaries", expect.objectContaining({ page_offset: 0 }));
    expect(result.page).toBe(1);
  });

  it("fails loudly when the database can't answer", async () => {
    const fake = signIn([]);
    fake.rpc.mockResolvedValueOnce({ data: null, error: { message: "boom" } });
    await expect(listPastNights({ query: "", dates: {} }, 1)).rejects.toThrow("Couldn't load past nights: boom");
  });
});

describe("listTopics", () => {
  it("reads the distinct topics from the database", async () => {
    const fake = signIn([[{ topic: "Kenya" }, { topic: "Music" }]]);
    expect(await listTopics()).toEqual(["Kenya", "Music"]);
    expect(fake.rpc).toHaveBeenCalledWith("round_topics", { topics_org_id: ORG });
  });
});
