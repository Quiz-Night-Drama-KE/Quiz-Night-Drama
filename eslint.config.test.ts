// @vitest-environment node
import { ESLint } from "eslint";
import { describe, expect, it } from "vitest";

const eslint = new ESLint();

async function rulesBrokenBy(code: string, filePath = "lib/example.ts") {
  const [result] = await eslint.lintText(code, { filePath });
  return result.messages.map((message) => message.ruleId);
}

describe("lint rules for this project", () => {
  it.each([
    ["a line comment", "// Adds one.\nexport const a = 1;\n"],
    ["a doc comment", "/** Adds one. */\nexport const a = 1;\n"],
    ["a multi-line fact", "/* fact: Safari\n does this. */\nexport const a = 1;\n"],
    ["an essay marked as a fact", `// fact: ${"word ".repeat(40)}\nexport const a = 1;\n`],
  ])("rejects %s", async (_name, code) => {
    expect(await rulesBrokenBy(code)).toContain("comments/facts-only");
  }, 30_000);

  it("allows a one-line outside fact", async () => {
    expect(await rulesBrokenBy("// fact: Servers run in UTC.\nexport const a = 1;\n")).toEqual([]);
  }, 30_000);

  it("ignores an inline eslint-disable, so it can't switch a rule off", async () => {
    const broken = await rulesBrokenBy("// eslint-disable-next-line\nsetTimeout(() => {}, 100);\n");
    expect(broken).toContain("no-restricted-syntax");
    expect(broken).toContain("comments/facts-only");
  }, 30_000);

  it.each(["setTimeout(() => {}, 1);\n", "window.setInterval(() => {}, 1);\n"])("rejects a new timer: %s", async (code) => {
    expect(await rulesBrokenBy(code)).toContain("no-restricted-syntax");
  }, 30_000);

  it("rejects the secret-key client outside the approved files", async () => {
    const code = 'import { createAdminClient } from "@/lib/supabase/admin";\nexport const a = createAdminClient;\n';
    expect(await rulesBrokenBy(code)).toContain("no-restricted-imports");
    expect(await rulesBrokenBy(code, "lib/ai/usage.ts")).not.toContain("no-restricted-imports");
  }, 30_000);
});
