import { describe, expect, it } from "vitest";
import { clientIpFrom } from "./clientIp";

describe("clientIpFrom", () => {
  it("takes the first forwarded address", () => {
    expect(clientIpFrom(new Headers({ "x-forwarded-for": "41.90.1.2, 10.0.0.1" }))).toBe("41.90.1.2");
  });

  it("falls back to x-real-ip, then to one shared unknown bucket", () => {
    expect(clientIpFrom(new Headers({ "x-real-ip": "41.90.1.3" }))).toBe("41.90.1.3");
    expect(clientIpFrom(new Headers())).toBe("unknown");
  });
});
