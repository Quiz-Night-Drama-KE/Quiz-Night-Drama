import { afterEach, describe, expect, it, vi } from "vitest";

async function policyFor(nodeEnv: string): Promise<string> {
  vi.resetModules();
  vi.stubEnv("NODE_ENV", nodeEnv);
  const { contentSecurityPolicy } = await import("./securityHeaders");
  return contentSecurityPolicy("abc");
}

describe("contentSecurityPolicy", () => {
  afterEach(() => vi.unstubAllEnvs());

  it("upgrades insecure requests in production", async () => {
    const policy = await policyFor("production");
    expect(policy).toContain("upgrade-insecure-requests");
    expect(policy).toContain("'nonce-abc'");
    expect(policy).not.toContain("'unsafe-eval'");
  });

  it("leaves requests alone on the dev server, so phones on the local network still load it", async () => {
    expect(await policyFor("development")).not.toContain("upgrade-insecure-requests");
  });
});
