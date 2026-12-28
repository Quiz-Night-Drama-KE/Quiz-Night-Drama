// @vitest-environment node
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const TEMPLATES_DIR = join(__dirname, "..", "..", "supabase", "templates");
const LOGO_URL = "https://pdkwzzurvtijtcwsksio.supabase.co/storage/v1/object/public/slide-images/logo-white-v2.png";

describe("auth email templates", () => {
  const templates = readdirSync(TEMPLATES_DIR).filter((name) => name.endsWith(".html"));

  it.each(templates)("%s loads the logo from public Storage, not the Site URL (inboxes can't reach localhost)", (name) => {
    const html = readFileSync(join(TEMPLATES_DIR, name), "utf8");
    expect(html).toContain(`src="${LOGO_URL}"`);
    expect(html).not.toMatch(/src="\{\{ \.SiteURL \}\}/);
  });

  it("has a branded email-change template that confirms through the app and returns to Account settings", () => {
    const html = readFileSync(join(TEMPLATES_DIR, "change-email.html"), "utf8");
    expect(html).toContain("{{ .NewEmail }}");
    expect(html).toContain("/auth/confirm?token_hash={{ .TokenHash }}&type=email_change&next=/account");
  });
});
