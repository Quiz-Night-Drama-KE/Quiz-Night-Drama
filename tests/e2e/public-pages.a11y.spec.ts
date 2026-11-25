import { expect, test } from "@playwright/test";
import { expectNoAxeViolations } from "./axe";

/** Pages anyone can open, checked with axe on desktop and phone sizes. */
const PAGES = [
  { path: "/login", heading: "Log in to Quiz Night Drama" },
  { path: "/signup", heading: "Create your organization" },
  { path: "/forgot-password", heading: /password/i },
  { path: "/privacy", heading: "Privacy Policy" },
  { path: "/terms", heading: "Terms of Service" },
  { path: "/join", heading: /join/i },
];

for (const viewport of [{ width: 1280, height: 800 }, { width: 390, height: 844 }]) {
  test.describe(`at ${viewport.width}px`, () => {
    test.use({ viewport });
    for (const { path, heading } of PAGES) {
      test(`${path} has no axe violations`, async ({ page }) => {
        await page.goto(path);
        await expect(page.getByRole("heading", { level: 1, name: heading })).toBeVisible();
        await expectNoAxeViolations(page, path);
      });
    }
  });
}

test("sign-in and sign-up link to the legal pages", async ({ page }) => {
  for (const path of ["/login", "/signup"]) {
    await page.goto(path);
    await expect(page.getByText("By continuing, you agree to our")).toBeVisible();
    await expect(page.getByRole("link", { name: "Terms of Service" })).toHaveAttribute("href", "/terms");
    await expect(page.getByRole("link", { name: "Privacy Policy" })).toHaveAttribute("href", "/privacy");
  }
});

test("the app is installable", async ({ page, request }) => {
  const manifest = await (await request.get("/manifest.webmanifest")).json();
  expect(manifest).toMatchObject({ name: "Quiz Night Drama", display: "standalone", start_url: "/" });
  expect(manifest.icons.map((icon: { sizes: string }) => icon.sizes)).toEqual(expect.arrayContaining(["192x192", "512x512"]));
  const worker = await request.get("/sw.js");
  expect(worker.ok()).toBe(true);
  await page.goto("/login");
  await expect(page.locator('link[rel="manifest"]')).toHaveAttribute("href", "/manifest.webmanifest");
});

test("pages send security headers and load without policy errors", async ({ page }) => {
  const violations: string[] = [];
  page.on("console", (message) => {
    if (message.type() === "error" && /Content Security Policy/i.test(message.text())) violations.push(message.text());
  });
  const response = await page.goto("/login");
  const headers = response!.headers();
  expect(headers["content-security-policy"]).toContain("frame-ancestors 'none'");
  expect(headers["strict-transport-security"]).toContain("max-age=");
  expect(headers["x-content-type-options"]).toBe("nosniff");
  expect(headers["referrer-policy"]).toBe("strict-origin-when-cross-origin");
  await page.goto("/join");
  await page.getByLabel("Game PIN").fill("123456");
  expect(violations).toEqual([]);
});

test("only the page's own scripts run: each request gets a new nonce, and injected scripts are blocked", async ({ page }) => {
  const first = (await page.goto("/login"))!.headers()["content-security-policy"];
  const second = (await page.goto("/login"))!.headers()["content-security-policy"];
  expect(first).toMatch(/script-src 'self' 'nonce-[\w+/=]+' 'strict-dynamic'/);
  expect(first).not.toContain("'unsafe-inline' 'strict-dynamic'");
  expect(first.match(/'nonce-([^']+)'/)![1]).not.toBe(second.match(/'nonce-([^']+)'/)![1]);

  // The page still works (React is running), but script an attacker slips into its HTML doesn't.
  await page.getByLabel("Email").fill("host@example.com");
  await expect(page.getByLabel("Email")).toHaveValue("host@example.com");
  const injectedRan = await page.evaluate(async () => {
    const container = document.createElement("div");
    container.innerHTML = `<img src="x" onerror="window.__injected = true"><a href="javascript:window.__injected = true">x</a>`;
    document.body.append(container);
    container.querySelector("a")!.click();
    await new Promise((resolve) => setTimeout(resolve, 300));
    return "__injected" in window;
  });
  expect(injectedRan).toBe(false);
});

test.describe("on a small phone (360px)", () => {
  test.use({ viewport: { width: 360, height: 740 }, isMobile: true, hasTouch: true });
  for (const { path, heading } of PAGES) {
    test(`${path} never scrolls sideways`, async ({ page }) => {
      await page.goto(path);
      await expect(page.getByRole("heading", { level: 1, name: heading })).toBeVisible();
      const { scrollWidth, clientWidth } = await page.evaluate(() => ({ scrollWidth: document.documentElement.scrollWidth, clientWidth: document.documentElement.clientWidth }));
      expect(scrollWidth).toBeLessThanOrEqual(clientWidth);
    });
  }
});

test("old section addresses redirect to the renamed ones", async ({ request }) => {
  for (const [from, to] of [["/library", "/plan"], ["/quizzes/abc", "/past-quizzes/abc"]]) {
    const response = await request.get(from, { maxRedirects: 0 });
    expect(response.status()).toBe(308);
    expect(response.headers().location).toBe(to);
  }
});
