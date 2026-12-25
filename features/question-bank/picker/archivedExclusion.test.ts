import { beforeEach, describe, expect, it, vi } from "vitest";
import { type FakeQuery, fakeSupabase, hasEq } from "@/lib/testing/fakeSupabase";
import { getHost } from "@/lib/auth/host";

vi.mock("server-only", () => ({}));
vi.mock("@/lib/auth/host", () => ({ getHost: vi.fn() }));
vi.mock("@/lib/actions/revalidate", () => ({ refresh: vi.fn() }));
vi.mock("@/lib/nights/venueHistory", () => ({ questionsUsedAtVenue: vi.fn(async () => []) }));
vi.mock("../tagging/topicTagging", () => ({ countUnchecked: vi.fn(async () => 0) }));

const { searchBank } = await import("./actions");
const { addFromBank } = await import("./addFromBankAction");
const { getBankOverview } = await import("../tagging/overviewActions");

const ORG = "00000000-0000-4000-8000-000000000001";
const NIGHT = "00000000-0000-4000-8000-000000000002";
const ROUND = "00000000-0000-4000-8000-000000000004";
const QUESTION = "00000000-0000-4000-8000-000000000003";

const archivedIsNull = (query: FakeQuery) => query.filters.some(([method, column, value]) => method === "is" && column === "archived_at" && value === null);

function signIn(respond: Parameters<typeof fakeSupabase>[0] = () => ({ data: [] })) {
  const fake = fakeSupabase(respond);
  vi.mocked(getHost).mockResolvedValue({ supabase: fake.supabase, orgId: ORG, userId: "u" } as never);
  return fake;
}

beforeEach(() => vi.clearAllMocks());

describe("archived questions are not offered for new nights", () => {
  it("searchBank only looks at live questions", async () => {
    const { queries } = signIn();
    await searchBank(NIGHT, {});
    const bank = queries.filter((query) => query.table === "questions" && query.filters.some(([method, column]) => method === "eq" && column === "org_id"));
    expect(bank.length).toBeGreaterThan(0);
    expect(bank.every(archivedIsNull)).toBe(true);
  });

  it("the bank counts and topic coverage skip archived questions", async () => {
    const { queries } = signIn();
    await getBankOverview();
    // The topic counts come from question_topic_counts, which skips archived questions in the database.
    const counted = queries.filter((query) => query.table === "questions");
    expect(counted).toHaveLength(1);
    expect(counted.every(archivedIsNull)).toBe(true);
  });

  it("addFromBank won't copy an archived question", async () => {
    const { queries } = signIn((query) => {
      if (query.table === "rounds" && !hasEq(query, "id", ROUND)) return { data: [] };
      if (query.table === "rounds") return { data: { org_id: ORG, planned_count: 5, questions: [] } };
      return { data: [] };
    });
    const result = await addFromBank(NIGHT, ROUND, [QUESTION]);
    expect(result.error).toMatch(/couldn’t be found/);
    const lookup = queries.find((query) => query.table === "questions");
    expect(lookup && archivedIsNull(lookup)).toBe(true);
    expect(queries.some((query) => query.action === "insert")).toBe(false);
  });
});
