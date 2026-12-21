// @vitest-environment node
import { describe, expect, it, vi } from "vitest";
import type { Host } from "@/lib/auth/host";

vi.mock("server-only", () => ({}));
vi.mock("@/lib/ai/client", () => ({ askForJson: vi.fn() }));
vi.mock("@/lib/ai/usage", () => ({ withAiAllowance: vi.fn() }));

const { MAX_TAGGING_BATCHES, tagAllUntagged } = await import("./topicTagging");
const { TOPIC_BATCH } = await import("@/lib/ai/topicPrompt");

const host = { orgId: "org" } as Host;

describe("tagAllUntagged", () => {
  it("keeps tagging full batches until a part batch shows the backlog is cleared", async () => {
    const batch = vi
      .fn()
      .mockResolvedValueOnce({ tagged: TOPIC_BATCH, flagged: 2 })
      .mockResolvedValueOnce({ tagged: TOPIC_BATCH, flagged: 1 })
      .mockResolvedValueOnce({ tagged: 40, flagged: 0 });
    expect(await tagAllUntagged(host, batch)).toEqual({ tagged: TOPIC_BATCH * 2 + 40, flagged: 3 });
    expect(batch).toHaveBeenCalledTimes(3);
  });

  it("stops after the batch limit, to stay under the AI per-minute cap", async () => {
    const batch = vi.fn().mockResolvedValue({ tagged: TOPIC_BATCH, flagged: 0 });
    expect((await tagAllUntagged(host, batch)).tagged).toBe(TOPIC_BATCH * MAX_TAGGING_BATCHES);
    expect(batch).toHaveBeenCalledTimes(MAX_TAGGING_BATCHES);
  });

  it("stops at an error, keeping what was tagged", async () => {
    const batch = vi.fn().mockResolvedValueOnce({ tagged: TOPIC_BATCH, flagged: 0 }).mockResolvedValueOnce({ error: "AI is busy." });
    expect(await tagAllUntagged(host, batch)).toEqual({ tagged: TOPIC_BATCH, flagged: 0, error: "AI is busy." });
  });

  it("does one cheap pass when nothing is untagged", async () => {
    const batch = vi.fn().mockResolvedValue({ tagged: 0, flagged: 0 });
    expect(await tagAllUntagged(host, batch)).toEqual({ tagged: 0, flagged: 0 });
    expect(batch).toHaveBeenCalledTimes(1);
  });
});
