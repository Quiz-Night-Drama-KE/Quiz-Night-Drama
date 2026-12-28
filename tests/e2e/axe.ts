import AxeBuilder from "@axe-core/playwright";
import { expect, type Page } from "@playwright/test";

export async function waitForAnimationsToSettle(page: Page): Promise<void> {
  await page.waitForFunction(() => {
    const isTickingClock = (animation: Animation) => {
      const target = animation.effect instanceof KeyframeEffect ? animation.effect.target : null;
      return !!target?.closest('[role="timer"]');
    };
    return document
      .getAnimations()
      .every((animation) => animation.playState !== "running" || animation.effect?.getTiming().iterations === Infinity || isTickingClock(animation));
  });
}

export async function expectNoAxeViolations(page: Page, label: string): Promise<void> {
  await waitForAnimationsToSettle(page);
  const { violations } = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"]).analyze();
  const summary = violations.map((violation) => `${violation.id} (${violation.impact}): ${violation.help}\n  ${violation.nodes.map((node) => node.target.join(" ")).join("\n  ")}`);
  expect(summary, `Accessibility problems on ${label}`).toEqual([]);
}
