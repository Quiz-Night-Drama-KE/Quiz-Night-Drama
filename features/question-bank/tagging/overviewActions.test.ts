import { beforeEach, describe, expect, it, vi } from "vitest";
import { fakeSupabase } from "@/lib/testing/fakeSupabase";
import { getHost } from "@/lib/auth/host";

vi.mock("next/server", () => ({ after: vi.fn() }));
vi.mock("@/lib/auth/host", () => ({ getHost: vi.fn() }));
vi.mock("./topicTagging", () => ({ catchUpQuestions: vi.fn(), countUnchecked: vi.fn(async () => 0) }));

const { getBankOverview } = await import("./overviewActions");

const ORG = "00000000-0000-4000-8000-000000000001";

function signIn(options: { topics?: unknown[]; topicsError?: boolean }) {
  const fake = fakeSupabase((query) => {
    if (query.table === "nights") return { data: [{ venue: "The Arc", night_date: "2026-03-06" }, { venue: null, night_date: "2025-01-01" }] };
    return { count: 0 };
  });
  fake.rpc.mockResolvedValue({ data: options.topics ?? [], error: options.topicsError ? { message: "boom" } : null });
  vi.mocked(getHost).mockResolvedValue({ supabase: fake.supabase, orgId: ORG } as never);
  return fake;
}

beforeEach(() => vi.clearAllMocks());

describe("getBankOverview", () => {
  it("takes the topics and their counts from the database, alphabetically", async () => {
    const fake = signIn({ topics: [{ name: "Sports", question_count: 4 }, { name: "Geography", question_count: 9 }] });
    const overview = await getBankOverview();
    expect(fake.rpc).toHaveBeenCalledWith("question_topic_counts", { topics_org_id: ORG });
    expect(overview).toMatchObject({
      topics: [{ name: "Geography", count: 9 }, { name: "Sports", count: 4 }],
      venues: ["The Arc"],
      hasNoVenue: true,
      years: ["2026", "2025"],
    });
  });

  it("returns an error when the topics can't be loaded", async () => {
    signIn({ topicsError: true });
    expect(await getBankOverview()).toEqual({ error: "Couldn't load your topics. Try again." });
  });
});
