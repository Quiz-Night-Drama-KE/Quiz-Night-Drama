import { expect, test } from "@playwright/test";
import { waitForAnimationsToSettle } from "./axe";

const page = (role: string) => `
  <div role="${role}"><i id="ring" style="display:block;width:100px;height:10px;transition:width 1s linear"></i></div>
  <script>let w = 100; const tick = () => { ring.style.width = (w += 5) + "px"; }; setInterval(tick, 900); setTimeout(tick, 50);</script>`;

test("waiting for animations ignores a ticking clock, but not other movement", async ({ page: tab }) => {
  tab.setDefaultTimeout(3_000);
  await tab.setContent(page("timer"));
  await tab.waitForFunction(() => document.getAnimations().length > 0);
  await waitForAnimationsToSettle(tab);

  await tab.setContent(page("presentation"));
  await tab.waitForFunction(() => document.getAnimations().length > 0);
  await expect(waitForAnimationsToSettle(tab)).rejects.toThrow(/Timeout/);
});
