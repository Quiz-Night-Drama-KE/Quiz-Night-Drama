// @vitest-environment node
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const TEMPLATES_DIR = join(__dirname, "..", "..", "supabase", "templates");
const LOGO_URL = "https://pdkwzzurvtijtcwsksio.supabase.co/storage/v1/object/public/email-assets/wordmark.png";

describe("auth email templates", () => {
  const templates = readdirSync(TEMPLATES_DIR).filter((name) => name.endsWith(".html"));

  it.each(templates)("%s loads the logo from public Storage, not the Site URL (inboxes can't reach localhost)", (name) => {
    const html = readFileSync(join(TEMPLATES_DIR, name), "utf8");
    expect(html).toContain(`src="${LOGO_URL}"`);
    expect(html).not.toMatch(/src="\{\{ \.SiteURL \}\}/);
  });
});
