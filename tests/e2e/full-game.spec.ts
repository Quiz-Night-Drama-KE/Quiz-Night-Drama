import { type Browser, expect, type Locator, type Page, test } from "@playwright/test";
import { createClient } from "@supabase/supabase-js";
import { expectNoAxeViolations } from "./axe";

/**
 * A whole quiz night: the host plans a night, starts it, two teams join on phones,
 * answer, the round is marked, a team flags a mark, the host awards it at the break and closes
 * the night, then deletes it again so the test leaves nothing behind.
 */

/**
 * Hosts can't delete a played night, so the test clears its own with the secret key (the CI job's
 * environment points at the test project). Without the key it leaves the night in place.
 */
async function deleteWithSecretKey(nightId: string) {
  const secretKey = process.env.SUPABASE_SECRET_KEY;
  if (!secretKey) return;
  const admin = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, secretKey, { auth: { persistSession: false, autoRefreshToken: false } });
  const { error } = await admin.from("nights").delete().eq("id", nightId);
  expect(error).toBeNull();
}

const email = process.env.E2E_HOST_EMAIL;
const password = process.env.E2E_HOST_PASSWORD;

test.skip(!email || !password, "Set E2E_HOST_EMAIL and E2E_HOST_PASSWORD (a confirmed test host account) to run end-to-end tests.");

const PHONE = { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true };

async function joinAsTeam(browser: Browser, pin: string, teamName: string): Promise<Page> {
  const context = await browser.newContext(PHONE);
  const phone = await context.newPage();
  await phone.goto(`/join?pin=${pin}`);
  await expect(phone.getByLabel("Game PIN")).toHaveValue(`${pin.slice(0, 3)} ${pin.slice(3)}`);
  await phone.getByLabel("Team name").fill(teamName);
  await phone.getByRole("button", { name: "Join the game" }).click();
  await expect(phone.getByRole("heading", { name: teamName })).toBeVisible();
  return phone;
}

/**
 * A new account (like a freshly made test host) is shown the welcome tour, then the help panel with the setup
 * checklist opens. Close both before doing anything, so neither covers a later click.
 */
async function dismissFirstVisitDialogs(host: Page) {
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

/** Picks a question type from the editor's Question type dropdown (its options open outside the dialog). */
async function chooseQuestionType(host: Page, editor: Locator, type: string) {
  await editor.getByRole("combobox", { name: "Question type" }).click();
  await host.getByRole("option", { name: type, exact: false }).first().click();
  await expect(editor.getByRole("combobox", { name: "Question type" })).toContainText(type);
}

/** Opens this run's night from Nights (Coming up, or Past once played), searching by its unique venue. */
async function openNight(host: Page, venue: string, tab: "Coming up" | "Past" = "Coming up") {
  await host.goto("/nights");
  await host.getByRole("tab", { name: new RegExp(`^${tab}`) }).click();
  await host.getByLabel("Search by title or venue").fill(venue);
  await host.getByRole("link", { name: new RegExp(venue) }).first().click();
  // A draft shows its Rounds; a played night shows its results. Both carry the night's title.
  await expect(host.getByRole("heading", { level: 1, name: new RegExp(venue) })).toBeVisible();
}

test("a host runs a full quiz night with two team phones", async ({ page: host, browser }) => {
  const stamp = Date.now().toString(36);
  const venue = `E2E Pub ${stamp}`;

  await test.step("login", async () => {
    await host.goto("/login");
    await host.getByLabel("Email").fill(email!);
    await host.getByLabel("Password", { exact: true }).fill(password!);
    await host.getByRole("button", { name: "Log in", exact: true }).click();
    await expect(host).toHaveURL(/\/nights$/);
    await dismissFirstVisitDialogs(host);
    await expectNoAxeViolations(host, "nights");

    // A failed earlier run can leave its test game running, which blocks starting another: end it.
    await host.goto("/live/game");
    const endLeftover = host.getByRole("button", { name: "End without saving" });
    await host.getByRole("heading", { level: 1 }).first().waitFor();
    if (await endLeftover.isVisible()) {
      await endLeftover.click();
      const confirm = host.getByRole("alertdialog");
      // Ending without saving asks the host to type "end quiz" first.
      await confirm.getByRole("textbox").fill("end quiz");
      await confirm.getByRole("button", { name: "End quiz", exact: true }).click();
      await expect(endLeftover).toBeHidden();
    }
    await host.goto("/nights");
  });

  await test.step("plan a night with one round of two questions", async () => {
    await host.goto("/nights");
    // New quiz night lives in the one Create menu (header button on wide screens).
    await host.getByRole("button", { name: "Create" }).first().click();
    await host.getByRole("menuitem", { name: "New quiz night" }).click();
    const dialog = host.getByRole("dialog", { name: "New quiz night" });
    await dialog.getByLabel("Venue").fill(venue);
    // Close the venue suggestions, as a host would by moving on to the next field.
    await dialog.getByLabel("Venue").press("Tab");
    // The date picker defaults to the next quiz night; the venue is unique per run, so it can't clash.
    await dialog.getByRole("button", { name: "Create quiz night" }).click();
    await expect(dialog).toBeHidden();
    await openNight(host, venue);
    await expect(host.getByRole("heading", { name: "Plan your first round" })).toBeVisible();
    await expectNoAxeViolations(host, "night plan");

    await host.getByRole("button", { name: "Add round" }).click();
    const roundDialog = host.getByRole("dialog", { name: "Add your first round" });
    await roundDialog.getByLabel("Topic").fill("Geography");
    await roundDialog.getByLabel("Topic").press("Tab");
    await roundDialog.getByLabel("Number of questions").fill("2");
    await roundDialog.getByRole("button", { name: "Add round" }).click();
    await expect(roundDialog).toBeHidden();
    // "Add question" offers With AI, Create myself or the library: write them by hand.
    await host.getByRole("button", { name: "Add question" }).click();
    await host.getByRole("menuitem", { name: "Create myself" }).click();

    const editor = host.getByRole("dialog", { name: "Round 1: Geography" });
    // Check once the menu has finished fading out, or its half-faded items fail colour contrast.
    // (Checked in the DOM: behind the open dialog it's already hidden from the accessibility tree.)
    await expect(host.locator('[data-slot="dropdown-menu-content"]')).toHaveCount(0);
    await expect(editor).toBeVisible();
    await expectNoAxeViolations(host, "question editor");
    await chooseQuestionType(host, editor, "Type answer");
    await editor.getByLabel("Question", { exact: true }).fill("What is the capital of Kenya?");
    await editor.getByLabel("Correct answer", { exact: true }).fill("Nairobi");
    await editor.getByRole("button", { name: "Save and next question" }).click();
    await expect(editor.getByText("Question 2 of 2")).toBeVisible();

    await chooseQuestionType(host, editor, "Button");
    await editor.getByLabel("Question", { exact: true }).fill("Which is the longest river in Kenya?");
    await editor.getByLabel("Correct answer", { exact: true }).fill("Tana");
    await editor.getByLabel("Wrong answer 1", { exact: true }).fill("Athi");
    await editor.getByLabel("Wrong answer 2", { exact: true }).fill("Nzoia");
    await editor.getByLabel("Wrong answer 3", { exact: true }).fill("Ewaso Ng'iro");
    await editor.getByRole("button", { name: "Save and finish round" }).click();
    await expect(editor).toBeHidden();
    await expect(host.getByText("2 of 2 questions", { exact: true })).toBeVisible();
    await expectNoAxeViolations(host, "night plan with a full round");
  });

  let pin = "";
  await test.step("start the night", async () => {
    await openNight(host, venue);
    await host.getByRole("button", { name: "Go live" }).click();
    // Players per team: left blank (no limit).
    await host.getByRole("dialog", { name: "Before you go live" }).getByRole("button", { name: "Start the night" }).click();
    await expect(host.getByText("Game PIN for tonight")).toBeVisible();
    pin = /(\d{3}) (\d{3})/.exec((await host.getByText(/^PIN \d{3} \d{3}/).textContent()) ?? "")!.slice(1).join("");
    expect(pin).toMatch(/^\d{6}$/);
    await expectNoAxeViolations(host, "host controls before the first round");
  });

  await test.step("the venue screen shows the PIN and QR code", async () => {
    const screen = await host.context().newPage();
    await screen.goto("/screen");
    await expect(screen.getByText(`Game PIN ${pin.slice(0, 3)} ${pin.slice(3)}`)).toBeAttached();
    await expect(screen.getByRole("img", { name: "QR code to join this game" })).toBeVisible();
    await expectNoAxeViolations(screen, "venue screen");
    await screen.close();
  });

  const brainiacs = await joinAsTeam(browser, pin, "Brainiacs");
  const cheetahs = await joinAsTeam(browser, pin, "Cheetahs");

  await test.step("play the round", async () => {
    await expect(host.getByText("Teams (2)")).toBeVisible();
    await expectNoAxeViolations(brainiacs, "phone waiting to start");
    await host.getByRole("button", { name: "Start round 1" }).click();

    await brainiacs.getByLabel("Answer to question 1").fill("nairobi");
    await brainiacs.getByLabel("Answer to question 1").press("Enter");
    await expect(brainiacs.getByRole("region", { name: "Question 1" }).getByText("Locked in!")).toBeVisible();
    await cheetahs.getByLabel("Answer to question 1").fill("Mombasa");
    await cheetahs.getByLabel("Answer to question 1").press("Enter");
    await expect(cheetahs.getByRole("region", { name: "Question 1" }).getByText("Locked in!")).toBeVisible();
    await expect(host.getByText("Every team has answered.")).toBeVisible();
    await expectNoAxeViolations(host, "host controls during a question");
    await expectNoAxeViolations(brainiacs, "phone answering a question");

    // After each scored question the host reveals its answer when ready, then moves on.
    await host.getByRole("button", { name: /^Reveal the answer/ }).click();
    // Marking the question takes several database round trips: allow for a slow connection.
    await expect(host.getByText(/, with its answer$/)).toBeVisible({ timeout: 30_000 });

    // Each team sees its result once the answer is shown; the Cheetahs think their wrong mark is unfair.
    await cheetahs.getByRole("button", { name: "Flag this mark" }).click();
    await cheetahs.getByLabel("What’s wrong with the mark?").fill("Mombasa was the capital once");
    await cheetahs.getByRole("button", { name: "Send flag" }).click();
    await expect(cheetahs.getByText("Flag sent")).toBeVisible();
    await expectNoAxeViolations(cheetahs, "phone result with a flag");

    await host.getByRole("button", { name: "Next question" }).click();
    await brainiacs.getByRole("button", { name: /\. Tana$/ }).click();
    await brainiacs.getByRole("button", { name: "Lock it in" }).click();
    await expect(brainiacs.getByRole("region", { name: "Question 2" }).getByText("Locked in!")).toBeVisible();
    await cheetahs.getByRole("button", { name: /\. Athi$/ }).click();
    await cheetahs.getByRole("button", { name: "Lock it in" }).click();
    await expect(cheetahs.getByRole("region", { name: "Question 2" }).getByText("Locked in!")).toBeVisible();

    await host.getByRole("button", { name: /^Reveal the answer/ }).click();
    // Marking the question takes several database round trips: allow for a slow connection.
    await expect(host.getByText(/, with its answer$/)).toBeVisible({ timeout: 30_000 });
    await host.getByRole("button", { name: "End round and mark" }).click();
    // The venue shows the check-in first; the host reveals the round's results when ready.
    await expect(host.getByText("The check-in poll, no scores yet")).toBeVisible();
    await host.getByRole("button", { name: "Reveal the round results" }).click();
    await expectNoAxeViolations(host, "host controls after marking");
  });

  await test.step("the host starts the break, then awards the flagged mark", async () => {
    // Mid-game the flag waits, folded into one quiet line.
    await expect(host.getByText("to review at the break")).toBeVisible();
    await host.getByRole("button", { name: "Start the break" }).click();
    await expect(host.getByRole("heading", { name: "The break" })).toBeVisible();
    await host.getByLabel("Reply to Cheetahs (optional)").fill("Fair, have it");
    await host.getByRole("button", { name: "Award the point" }).click();
    await expect(host.getByRole("button", { name: "Award the point" })).toHaveCount(0);
  });

  await test.step("final scores, then revealing the winner ends the quiz", async () => {
    await host.getByRole("button", { name: "Final standings" }).click();
    const standings = host.getByRole("heading", { name: "Final standings" }).locator("..");
    await expect(standings.getByText("1. Brainiacs")).toBeVisible();
    await expect(standings.getByText("2. Cheetahs")).toBeVisible();
    await expectNoAxeViolations(host, "final scores");

    await host.getByRole("button", { name: "Reveal 1st runner-up" }).click();
    await host.getByRole("button", { name: "Reveal winner" }).click();
    await expect(host.getByRole("heading", { name: "The quiz is over" })).toBeVisible();
    // The venue keeps the winner up after the quiz ends.
    const screen = await host.context().newPage();
    await screen.goto("/screen");
    await expect(screen.getByText("Brainiacs").first()).toBeVisible();
    await expect(screen.getByText("The quiz starts soon")).toHaveCount(0);
    await screen.close();
    await brainiacs.reload();
    await expect(brainiacs.getByRole("heading", { name: "This game has ended" })).toBeVisible();
    await expect(brainiacs.getByRole("heading", { name: "Final results" })).toBeVisible();
    await brainiacs.getByText("Round 1: Geography").click();
    await expect(brainiacs.getByText("Correct answer").first()).toBeVisible();
    await expect(brainiacs.getByText("Tana").first()).toBeVisible();
    await expectNoAxeViolations(brainiacs, "phone after the game");
  });

  await test.step("the night is in Nights, kept for good; the test removes it behind the scenes", async () => {
    await openNight(host, venue, "Past");
    await expect(host.getByText("What is the capital of Kenya?")).toBeVisible();
    // Played nights are the record of what happened, so hosts can't delete them.
    await expect(host.getByRole("button", { name: "Delete quiz" })).toHaveCount(0);
    await deleteWithSecretKey(new URL(host.url()).pathname.split("/").at(-1)!);
  });
});
