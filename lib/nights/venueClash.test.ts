import { describe, expect, it, vi } from "vitest";
import { fakeSupabase } from "@/lib/testing/fakeSupabase";

vi.mock("server-only", () => ({}));
const { venueClashMessage } = await import("./venueClash");

const host = (respond: Parameters<typeof fakeSupabase>[0]) => {
  const fake = fakeSupabase(respond);
  return { host: { supabase: fake.supabase, orgId: "org-1" } as never, queries: fake.queries };
};

describe("venueClashMessage", () => {
  it("names the night already at that venue on that date, and where to find it", async () => {
    const { host: h, queries } = host(() => ({ data: { title: "Racket Club, Fri 2 Jan 2027", status: "draft" } }));
    expect(await venueClashMessage(h, "Racket Club", "2027-01-02")).toBe("“Racket Club, Fri 2 Jan 2027” is already at Racket Club on 2 Jan 2027 (under Coming up in Nights). Pick another date.");
    expect(queries[0].filters).toEqual(expect.arrayContaining([["eq", "org_id", "org-1"], ["eq", "venue_key", "racket club"], ["eq", "night_date", "2027-01-02"]]));
  });

  it("points to Past for a played night, and leaves out the night being edited", async () => {
    const { host: h, queries } = host(() => ({ data: { title: "Finals", status: "played" } }));
    expect(await venueClashMessage(h, "Racket Club", "2027-01-02", "n1")).toMatch(/under Past/);
    expect(queries[0].filters).toContainEqual(["neq", "id", "n1"]);
  });

  it("falls back to a plain message when the night can't be read", async () => {
    const { host: h } = host(() => ({ data: null }));
    expect(await venueClashMessage(h, "Racket Club", "2027-01-02")).toMatch(/^There’s already a quiz at Racket Club on 2 Jan 2027/);
  });
});
