import { afterEach, describe, expect, it, vi } from "vitest";
import { checkFreshnessGroup } from "./freshnessRequest";

const group = [{ text: "Capital of Kenya?", answer: "Nairobi", year: null }] as Parameters<typeof checkFreshnessGroup>[0];

afterEach(() => vi.unstubAllGlobals());

describe("checkFreshnessGroup", () => {
  it("returns the reasons from the route", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => Response.json({ reasons: ["Records get broken."] })));
    expect(await checkFreshnessGroup(group)).toEqual(["Records get broken."]);
  });

  it("stops at once when the host is signed out, since retrying can't help", async () => {
    const fetchMock = vi.fn(async () => Response.json({ error: "Signed out" }, { status: 401 }));
    vi.stubGlobal("fetch", fetchMock);
    expect(await checkFreshnessGroup(group)).toBeNull();
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });
});
