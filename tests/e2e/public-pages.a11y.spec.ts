import { expect, test } from "@playwright/test";
import { expectNoAxeViolations } from "./axe";

const PAGES = [
  { path: "/login", heading: "Ready for tonight’s round?" },
  { path: "/signup", heading: /Accounts are by invitation|Create your organization/ },
  { path: "/forgot-password", heading: /password/i },
  { path: "/privacy", heading: "Privacy Policy" },
  { path: "/terms", heading: "Terms of Service" },
  { path: "/cookies", heading: "Cookie Policy" },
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

test("sign-in links to the legal pages", async ({ page }) => {
  for (const path of ["/login"]) {
    await page.goto(path);
    await expect(page.getByText("By continuing, you agree to our")).toBeVisible();
    await expect(page.getByRole("link", { name: "Terms of Service" })).toHaveAttribute("href", "/terms");
    await expect(page.getByRole("link", { name: "Privacy Policy" })).toHaveAttribute("href", "/privacy");
  }
});

for (const viewport of [{ width: 390, height: 844 }, { width: 768, height: 1024 }]) {
  test(`the floating WhatsApp button clears footer links at ${viewport.width}px`, async ({ page }) => {
    await page.setViewportSize(viewport);
    await page.goto("/privacy");
    await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));

    const button = await page.getByRole("link", { name: "Chat with support on WhatsApp" }).boundingBox();
    const footer = await page.getByRole("navigation", { name: "Footer" }).boundingBox();
    expect(button).not.toBeNull();
    expect(footer).not.toBeNull();
    const position = await page.getByRole("link", { name: "Chat with support on WhatsApp" }).evaluate((element) => getComputedStyle(element).position);
    expect(position).toBe("fixed");
    expect(button!.x + button!.width).toBe(viewport.width - 16);
    expect(button!.y + button!.height).toBe(viewport.height - 16);
    expect(button!.y).toBeGreaterThanOrEqual(footer!.y + footer!.height);
  });

  test(`the legal-page floating buttons clear footer links at ${viewport.width}px`, async ({ page }) => {
    await page.setViewportSize(viewport);
    await page.goto("/terms");
    await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));

    await expect(page.getByRole("button", { name: "Back to top" })).toBeVisible();
    const backToTop = await page.getByRole("button", { name: "Back to top" }).boundingBox();
    const whatsapp = await page.getByRole("link", { name: "Chat with support on WhatsApp" }).boundingBox();
    const footer = await page.getByRole("navigation", { name: "Footer" }).boundingBox();
    expect(backToTop).not.toBeNull();
    expect(whatsapp).not.toBeNull();
    expect(footer).not.toBeNull();
    expect(backToTop!.y + backToTop!.height).toBeLessThanOrEqual(whatsapp!.y);
    expect(footer!.y + footer!.height).toBeLessThanOrEqual(backToTop!.y);
  });
}

test("Home on a sign-in page leads to the landing page", async ({ page }) => {
  await page.goto("/login");
  await page.getByRole("link", { name: "Home", exact: true }).click();
  await expect(page.getByRole("heading", { level: 1, name: /Join tonight/ })).toBeVisible();
});

test("the join page has the footer, and its legal links open a new tab so a team never loses its place", async ({ page }) => {
  await page.goto("/join");
  const footer = page.getByRole("navigation", { name: "Footer" });
  for (const [name, href] of [["Privacy Policy", "/privacy"], ["Terms of Service", "/terms"], ["Cookie Policy", "/cookies"]]) {
    const link = footer.getByRole("link", { name });
    await expect(link).toHaveAttribute("href", href);
    await expect(link).toHaveAttribute("target", "_blank");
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

for (const width of [320, 360, 390]) {
  test.describe(`on a phone (${width}px)`, () => {
    test.use({ viewport: { width, height: 844 }, isMobile: true, hasTouch: true });
    for (const { path, heading } of PAGES) {
      test(`${path} never scrolls sideways`, async ({ page }) => {
        await page.goto(path);
        await expect(page.getByRole("heading", { level: 1, name: heading })).toBeVisible();
        const { scrollWidth, clientWidth } = await page.evaluate(() => ({ scrollWidth: document.documentElement.scrollWidth, clientWidth: document.documentElement.clientWidth }));
        expect(scrollWidth).toBeLessThanOrEqual(clientWidth);
      });
    }
  });
}

test.describe("forms with errors showing", () => {
  for (const viewport of [{ width: 1280, height: 800 }, { width: 390, height: 844 }]) {
    test(`an empty forgot-password form has no axe violations and marks its field at ${viewport.width}px`, async ({ page }) => {
      await page.setViewportSize(viewport);
      await page.goto("/forgot-password");
      const email = page.getByLabel(/^Email/);
      await expect(email).toHaveAttribute("required", "");
      await page.getByRole("button", { name: /reset|send/i }).click();
      await expect(email).toHaveAttribute("aria-invalid", "true");
      await expectNoAxeViolations(page, "/forgot-password with an error");
    });
  }
});

test("old section addresses redirect to the renamed ones", async ({ request }) => {
  for (const [from, to] of [["/plan", "/nights"], ["/plan/abc", "/nights/abc"], ["/past-quizzes/abc", "/nights/abc"], ["/library", "/nights"], ["/quizzes/abc", "/nights/abc"], ["/live", "/nights"]]) {
    const response = await request.get(from, { maxRedirects: 0 });
    expect(response.status()).toBe(308);
    expect(response.headers().location).toBe(to);
  }
});
