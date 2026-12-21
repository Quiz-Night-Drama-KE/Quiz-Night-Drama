// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
vi.mock("../queries", () => ({ getRunningGame: vi.fn() }));
let requestHost = "localhost:3000";
vi.mock("next/headers", () => ({ headers: async () => new Headers({ host: requestHost }) }));
vi.mock("node:os", () => ({
  networkInterfaces: () => ({
    lo0: [{ family: "IPv4", internal: true, address: "127.0.0.1" }],
    en0: [{ family: "IPv6", internal: false, address: "fe80::1" }, { family: "IPv4", internal: false, address: "192.168.100.27" }],
  }),
}));

const { joinUrlFor, lanAddress } = await import("./venue");

describe("joinUrlFor", () => {
  beforeEach(() => vi.stubEnv("NODE_ENV", "development"));
  afterEach(() => vi.unstubAllEnvs());

  it("swaps localhost for the laptop's network address while testing locally, so phones can reach it", async () => {
    requestHost = "localhost:3000";
    expect(await joinUrlFor("482913")).toBe("http://192.168.100.27:3000/join?pin=482913");
  });

  it("keeps a network address the screen was already opened on", async () => {
    requestHost = "192.168.100.27:3000";
    expect(await joinUrlFor("482913")).toBe("http://192.168.100.27:3000/join?pin=482913");
  });

  it("never changes a real deployed address", async () => {
    vi.stubEnv("NODE_ENV", "production");
    requestHost = "quiznightdrama.vercel.app";
    expect(await joinUrlFor("482913")).toBe("https://quiznightdrama.vercel.app/join?pin=482913");
  });

  it("picks the first outward IPv4 address", () => {
    expect(lanAddress({ lo0: [{ family: "IPv4", internal: true, address: "127.0.0.1" }] } as never)).toBeNull();
    expect(lanAddress()).toBe("192.168.100.27");
  });
});
