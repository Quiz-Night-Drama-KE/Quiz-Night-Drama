import { type Browser, expect, type Locator, type Page, test } from "@playwright/test";
import { expectNoAxeViolations } from "./axe";
import { dismissFirstVisitDialogs } from "./firstVisit";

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

async function chooseQuestionType(host: Page, editor: Locator, type: string) {
  await editor.getByRole("combobox", { name: "Question type" }).click();
  await host.getByRole("option", { name: type, exact: false }).first().click();
  await expect(editor.getByRole("combobox", { name: "Question type" })).toContainText(type);
}

async function openNight(host: Page, venue: string, tab: "Coming up" | "Past" = "Coming up") {
  await host.goto("/nights");
  await host.getByRole("tab", { name: new RegExp(`^${tab}`) }).click();
  await host.getByLabel("Search by title or venue").fill(venue);
  await host.getByRole("link", { name: new RegExp(venue) }).first().click();
  await expect(host.getByRole("heading", { level: 1, name: new RegExp(venue) })).toBeVisible();
}

test("a host runs a full quiz night with two team phones", async ({ page: host, browser }) => {
  const stamp = Date.now().toString(36);
  const venue = `E2E Pub ${stamp}`;

  await test.step("login", async () => {
    await host.goto("/login");
    await host.getByLabel("Email").fill(email!);
    await host.getByLabel(/^Password/).fill(password!);
    await host.getByRole("button", { name: "Log in", exact: true }).click();
    await expect(host).toHaveURL(/\/nights$/);
    await dismissFirstVisitDialogs(host);
    await expectNoAxeViolations(host, "nights");

    await host.goto("/live/game");
    const endLeftover = host.getByRole("button", { name: "End without saving" });
    await host.getByRole("heading", { level: 1 }).first().waitFor();
    if (await endLeftover.isVisible()) {
      await endLeftover.click();
      const confirm = host.getByRole("alertdialog");
      await confirm.getByRole("textbox").fill("end quiz");
      await confirm.getByRole("button", { name: "End quiz", exact: true }).click();
      await expect(endLeftover).toBeHidden();
    }
    await host.goto("/nights");
  });

  await test.step("plan a night with one round of two questions", async () => {
    await host.goto("/nights");
    await host.getByRole("button", { name: "New quiz night" }).filter({ visible: true }).first().click();
    const dialog = host.getByRole("dialog", { name: "New quiz night" });
    await dialog.getByLabel("Venue").fill(venue);
    await dialog.getByLabel("Venue").press("Tab");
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
    await host.getByRole("button", { name: "Add question" }).click();
    await host.getByRole("menuitem", { name: "Create myself" }).click();

    const editor = host.getByRole("dialog", { name: "Round 1: Geography" });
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
    const screenDuringQuestion = await host.context().newPage();
    await screenDuringQuestion.goto("/screen");
    await expect(screenDuringQuestion.getByText("What is the capital of Kenya?")).toBeVisible();
    await expectNoAxeViolations(screenDuringQuestion, "venue screen during a question");
    await screenDuringQuestion.close();
    await expectNoAxeViolations(brainiacs, "phone answering a question");

    await host.getByRole("button", { name: /^Reveal the answer/ }).click();
    await expect(host.getByText(/, with its answer$/)).toBeVisible({ timeout: 30_000 });

    await cheetahs.getByRole("button", { name: "Flag this mark" }).click();
    await cheetahs.getByLabel("What’s wrong with the mark?").fill("Mombasa was the capital once");
    await cheetahs.getByRole("button", { name: "Send flag" }).click();
    await expect(cheetahs.getByText("Flag sent")).toBeVisible();
    await expectNoAxeViolations(cheetahs, "phone result with a flag");

    await host.getByRole("button", { name: "Next question" }).click();
    await brainiacs.getByRole("button", { name: /\. Tana$/ }).click();
    await expectNoAxeViolations(brainiacs, "phone with a choice picked");
    await brainiacs.getByRole("button", { name: "Lock it in" }).click();
    await expect(brainiacs.getByRole("region", { name: "Question 2" }).getByText("Locked in!")).toBeVisible();
    await cheetahs.getByRole("button", { name: /\. Athi$/ }).click();
    await cheetahs.getByRole("button", { name: "Lock it in" }).click();
    await expect(cheetahs.getByRole("region", { name: "Question 2" }).getByText("Locked in!")).toBeVisible();

    await host.getByRole("button", { name: /^Reveal the answer/ }).click();
    await expect(host.getByText(/, with its answer$/)).toBeVisible({ timeout: 30_000 });
    await host.getByRole("button", { name: "End round and mark" }).click();
    await expect(host.getByText(/^The check-in poll: \d+ of \d+ teams? answered$/)).toBeVisible();
    await expect(brainiacs.getByRole("region", { name: "Check-in" })).toBeVisible();
    await expectNoAxeViolations(brainiacs, "phone check-in while the round is marked");
    await host.getByRole("button", { name: "Reveal the round results" }).click();
    await expectNoAxeViolations(host, "host controls after marking");
  });

  await test.step("the host starts the break, then awards the flagged mark", async () => {
    await expect(host.getByText("to review at the break")).toBeVisible();
    await host.getByRole("button", { name: "Start the break" }).click();
    await expect(host.getByRole("heading", { name: "The break" })).toBeVisible();
    await host.getByLabel("Reply to Cheetahs (optional)").fill("Fair, have it");
    await host.getByRole("button", { name: "Award mark" }).click();
    await expect(host.getByRole("button", { name: "Award mark" })).toHaveCount(0);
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

  await test.step("the night is in Nights, kept for good", async () => {
    await openNight(host, venue, "Past");
    await expect(host.getByText("What is the capital of Kenya?")).toBeVisible();
    await expect(host.getByRole("button", { name: "Delete quiz" })).toHaveCount(0);
  });
});
