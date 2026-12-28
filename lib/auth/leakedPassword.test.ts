// @vitest-environment node
import { createHash } from "node:crypto";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { isLeakedPassword } from "./leakedPassword";

const PASSWORD = "Password123";
const HASH = createHash("sha1").update(PASSWORD).digest("hex").toUpperCase();
const fetchMock = vi.fn();

describe("isLeakedPassword", () => {
  beforeEach(() => {
    fetchMock.mockReset();
    vi.stubGlobal("fetch", fetchMock);
    vi.spyOn(console, "error").mockImplementation(() => {});
  });
  afterEach(() => {
    vi.mocked(console.error).mockClear();
    vi.unstubAllGlobals();
  });

  it("finds a leaked password, sending only the first 5 characters of its hash", async () => {
    fetchMock.mockResolvedValue(new Response(`${"0".repeat(35)}:4\r\n${HASH.slice(5)}:1505573`));
    expect(await isLeakedPassword(PASSWORD)).toBe(true);
    const request = JSON.stringify(fetchMock.mock.calls[0]);
    expect(fetchMock.mock.calls[0][0]).toBe(`https://api.pwnedpasswords.com/range/${HASH.slice(0, 5)}`);
    expect(request).not.toContain(PASSWORD);
    expect(request).not.toContain(HASH.slice(5));
  });

  it("allows a password that isn't listed, or only matches padding", async () => {
    fetchMock.mockResolvedValueOnce(new Response(`${"0".repeat(35)}:4`));
    expect(await isLeakedPassword(PASSWORD)).toBe(false);
    fetchMock.mockResolvedValueOnce(new Response(`${HASH.slice(5)}:0`));
    expect(await isLeakedPassword(PASSWORD)).toBe(false);
  });

  it("lets people through when the service fails or can't be reached", async () => {
    fetchMock.mockResolvedValueOnce(new Response("", { status: 503 }));
    expect(await isLeakedPassword(PASSWORD)).toBe(false);
    fetchMock.mockRejectedValueOnce(new Error("timeout"));
    expect(await isLeakedPassword(PASSWORD)).toBe(false);
    expect(console.error).toHaveBeenCalledTimes(2);
  });
});
