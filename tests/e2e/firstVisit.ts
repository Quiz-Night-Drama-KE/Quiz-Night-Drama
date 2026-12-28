import { expect, type Page } from "@playwright/test";

export async function dismissFirstVisitDialogs(host: Page) {
  const tour = host.getByRole("dialog").filter({ hasText: /1 of \d/ });
  try {
    await tour.waitFor({ state: "visible", timeout: 5_000 });
    await tour.getByRole("button", { name: /close/i }).click();
    await expect(tour).toBeHidden();
  } catch {
  }
  const closeHelp = host.getByRole("button", { name: "Close help" });
  try {
    await closeHelp.waitFor({ state: "visible", timeout: 5_000 });
    await closeHelp.click();
  } catch {
  }
}
