import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
vi.mock("next/headers", () => ({ headers: vi.fn() }));

import { isLocalHost } from "./venue";

describe("isLocalHost", () => {
  it("treats this computer and private network addresses as local (served over http)", () => {
    for (const host of ["localhost:3000", "192.168.100.26:3000", "10.0.0.5", "172.20.1.4:3000", "rachels-mac.local:3000", "127.0.0.1:3100"]) {
      expect(isLocalHost(host)).toBe(true);
    }
  });

  it("treats public addresses as https", () => {
    for (const host of ["quiznightdrama.co.ke", "172.32.0.1", "192.169.0.1", "app.vercel.app"]) {
      expect(isLocalHost(host)).toBe(false);
    }
  });
});
