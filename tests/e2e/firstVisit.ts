import { expect, type Page } from "@playwright/test";

/**
 * A new account (like a freshly made test host) is shown the welcome tour, then the help panel with the setup
 * checklist opens. Close both before doing anything, so neither covers a later click.
 */
export async function dismissFirstVisitDialogs(host: Page) {
  const tour = host.getByRole("dialog").filter({ hasText: /1 of \d/ });
  try {
    await tour.waitFor({ state: "visible", timeout: 5_000 });
    await tour.getByRole("button", { name: /close/i }).click();
    await expect(tour).toBeHidden();
  } catch {
    // Already seen on this account.
  }
  const closeHelp = host.getByRole("button", { name: "Close help" });
  try {
    await closeHelp.waitFor({ state: "visible", timeout: 5_000 });
    await closeHelp.click();
  } catch {
    // The setup checklist is finished or hidden on this account.
  }
}
