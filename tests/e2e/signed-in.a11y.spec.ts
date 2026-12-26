import { expect, type Page, test } from "@playwright/test";
import { expectNoAxeViolations } from "./axe";

/**
 * The signed-in pages a host uses between quiz nights, checked with axe and for sideways scrolling on a
 * laptop and a phone, plus the dialogs that create things. Runs as the test host (CI: the test project).
 * The night plan, question editor and live screens are checked inside the full quiz night.
 */

const email = process.env.E2E_HOST_EMAIL;
const password = process.env.E2E_HOST_PASSWORD;

test.skip(!email || !password, "Set E2E_HOST_EMAIL and E2E_HOST_PASSWORD (a confirmed test host account) to run end-to-end tests.");

const PAGES = [
  { path: "/nights", heading: "Nights" },
  { path: "/questions", heading: "Questions" },
  { path: "/venues", heading: "Venues" },
  { path: "/users", heading: "Team" },
  { path: "/account", heading: "Account settings" },
];

async function logIn(page: Page) {
  await page.goto("/login");
  await page.getByLabel("Email").fill(email!);
  await page.getByLabel(/^Password/).fill(password!);
  await page.getByRole("button", { name: "Log in", exact: true }).click();
  await expect(page).toHaveURL(/\/nights$/);
  // A new test account sees the welcome tour and the setup checklist first: close them if they show.
  const tour = page.getByRole("dialog").filter({ hasText: /1 of \d/ });
  if (await tour.isVisible({ timeout: 5_000 }).catch(() => false)) {
    await tour.getByRole("button", { name: /close/i }).click();
    await expect(tour).toBeHidden();
  }
  const closeHelp = page.getByRole("button", { name: "Close help" });
  if (await closeHelp.isVisible({ timeout: 5_000 }).catch(() => false)) await closeHelp.click();
}

async function expectNoSidewaysScroll(page: Page, label: string) {
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  expect(overflow, `${label} scrolls sideways by ${overflow}px`).toBeLessThanOrEqual(0);
}

for (const viewport of [{ width: 1280, height: 800 }, { width: 390, height: 844 }]) {
  test(`signed-in pages pass axe and don't scroll sideways at ${viewport.width}px`, async ({ page }) => {
    await page.setViewportSize(viewport);
    await logIn(page);
    for (const { path, heading } of PAGES) {
      await test.step(path, async () => {
        await page.goto(path);
        await expect(page.getByRole("heading", { level: 1, name: heading })).toBeVisible();
        await expectNoAxeViolations(page, `${path} at ${viewport.width}px`);
        await expectNoSidewaysScroll(page, `${path} at ${viewport.width}px`);
      });
    }
  });

  test(`the create dialogs pass axe at ${viewport.width}px`, async ({ page }) => {
    await page.setViewportSize(viewport);
    await logIn(page);

    await test.step("add a venue", async () => {
      await page.goto("/venues");
      await page.getByRole("button", { name: "Add venue" }).first().click();
      const dialog = page.getByRole("dialog");
      await expect(dialog.getByLabel(/Name/).first()).toBeVisible();
      await expectNoAxeViolations(page, `Add venue dialog at ${viewport.width}px`);
      await dialog.getByRole("button", { name: "Cancel" }).click();
      await expect(dialog).toBeHidden();
    });

    await test.step("invite someone", async () => {
      await page.goto("/users");
      await page.getByRole("button", { name: "Invite someone" }).first().click();
      await expect(page.getByLabel(/^Email address/)).toBeVisible();
      await expectNoAxeViolations(page, `Invite dialog at ${viewport.width}px`);
      await page.keyboard.press("Escape");
      await expect(page.getByLabel(/^Email address/)).toBeHidden();
    });

    await test.step("new quiz night", async () => {
      await page.goto("/nights");
      await page.getByRole("button", { name: "Create" }).first().click();
      await page.getByRole("menuitem", { name: "New quiz night" }).click();
      const dialog = page.getByRole("dialog", { name: "New quiz night" });
      await expect(dialog).toBeVisible();
      await expectNoAxeViolations(page, `New quiz night dialog at ${viewport.width}px`);
      await dialog.getByRole("button", { name: "Cancel" }).click();
      await expect(dialog).toBeHidden();
    });
  });
}
