import AxeBuilder from "@axe-core/playwright";
import { expect, type Page } from "@playwright/test";

/** Fails with a readable list if axe finds WCAG 2.2 A/AA problems on the page as it is now. */
export async function expectNoAxeViolations(page: Page, label: string): Promise<void> {
  // Let colour fades and pop-ins finish: halfway through, a picked answer is white text on a half-filled row.
  // Looping animations (a pulsing dot, a spinner) never finish, so only finite ones are waited for.
  await page.waitForFunction(() =>
    document.getAnimations().every((animation) => animation.playState !== "running" || animation.effect?.getTiming().iterations === Infinity),
  );
  const { violations } = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"]).analyze();
  const summary = violations.map((violation) => `${violation.id} (${violation.impact}): ${violation.help}\n  ${violation.nodes.map((node) => node.target.join(" ")).join("\n  ")}`);
  expect(summary, `Accessibility problems on ${label}`).toEqual([]);
}
