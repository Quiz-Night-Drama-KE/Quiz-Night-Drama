import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { getHost } from "@/lib/auth/host";

vi.mock("server-only", () => ({}));
vi.mock("@/lib/auth/host", () => ({ getHost: vi.fn() }));

const { lookUpYouTubeVideo } = await import("./musicActions");
const VIDEO = "dQw4w9WgXcQ";

function youTubeAnswers(status: number, body: unknown = {}) {
  vi.stubGlobal("fetch", vi.fn(async () => new Response(JSON.stringify(body), { status })));
}

beforeEach(() => vi.mocked(getHost).mockResolvedValue({ userId: "u" } as never));
afterEach(() => vi.unstubAllGlobals());

describe("lookUpYouTubeVideo", () => {
  it("reads a playable video's title into a song and artist", async () => {
    youTubeAnswers(200, { title: "Gidi Gidi Maji Maji - Unbwogable (Lyrics)", author_name: "Some channel" });
    expect(await lookUpYouTubeVideo(VIDEO)).toMatchObject({ status: "playable", title: "Gidi Gidi Maji Maji - Unbwogable (Lyrics)" });
  });

  it("says a video is blocked when YouTube won't let it play elsewhere (401)", async () => {
    youTubeAnswers(401);
    expect(await lookUpYouTubeVideo(VIDEO)).toEqual({ status: "blocked" });
  });

  it("says a video is missing when YouTube doesn't know it (400 or 404)", async () => {
    youTubeAnswers(400);
    expect(await lookUpYouTubeVideo(VIDEO)).toEqual({ status: "missing" });
    youTubeAnswers(404);
    expect(await lookUpYouTubeVideo(VIDEO)).toEqual({ status: "missing" });
  });

  it("says nothing it can't know: YouTube down, signed out, or not a video id", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => { throw new Error("offline"); }));
    expect(await lookUpYouTubeVideo(VIDEO)).toEqual({ status: "unknown" });
    expect(await lookUpYouTubeVideo("not an id")).toEqual({ status: "unknown" });
    vi.mocked(getHost).mockResolvedValue(null as never);
    youTubeAnswers(200, { title: "x" });
    expect(await lookUpYouTubeVideo(VIDEO)).toEqual({ status: "unknown" });
  });
});
