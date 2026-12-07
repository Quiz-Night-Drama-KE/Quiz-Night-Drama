import { type Browser, expect, type Page, test } from "@playwright/test";
import { expectNoAxeViolations } from "./axe";

/**
 * A whole quiz night: the host plans a night, starts it, two teams join on phones,
 * answer, the round is marked, a team flags a mark, the host awards it and closes
 * the night, then deletes it again so the test leaves nothing behind.
 */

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

test("a host runs a full quiz night with two team phones", async ({ page: host, browser }) => {
  const stamp = Date.now().toString(36);
  const venue = `E2E Pub ${stamp}`;

  // A new account (like a freshly made test host) is offered the welcome tour: skip it whenever it shows.
  await host.addLocatorHandler(host.getByRole("dialog", { name: "Welcome to Quiz Night Drama" }), async (dialog) => {
    await dialog.getByRole("button", { name: "Skip" }).click();
  });

  await test.step("login", async () => {
    await host.goto("/login");
    await host.getByLabel("Email").fill(email!);
    await host.getByLabel("Password", { exact: true }).fill(password!);
    await host.getByRole("button", { name: "Login", exact: true }).click();
    await expect(host).toHaveURL(/\/nights$/);
    await expectNoAxeViolations(host, "nights");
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
    await host.getByRole("link", { name: new RegExp(venue) }).click();
    await expect(host.getByRole("heading", { name: "Rounds" })).toBeVisible();
    await expectNoAxeViolations(host, "night plan");

    await host.getByRole("button", { name: "Add round" }).click();
    const roundDialog = host.getByRole("dialog", { name: "Add your first round" });
    await roundDialog.getByLabel("Topic").fill("Geography");
    await roundDialog.getByLabel("Topic").press("Tab");
    await roundDialog.getByLabel("Number of questions").fill("2");
    await roundDialog.getByRole("button", { name: "Add round" }).click();
    await expect(roundDialog).toBeHidden();
    await host.getByRole("button", { name: "Add question" }).click();

    const editor = host.getByRole("dialog", { name: "Round 1: Geography" });
    await expectNoAxeViolations(host, "question editor");
    await editor.getByRole("button", { name: "Type answer" }).click();
    await editor.getByLabel("Question", { exact: true }).fill("What is the capital of Kenya?");
    await editor.getByLabel("Correct answer", { exact: true }).fill("Nairobi");
    await editor.getByRole("button", { name: "Save and next question" }).click();
    await expect(editor.getByText("Question 2 of 2")).toBeVisible();

    await editor.getByRole("button", { name: "Button" }).click();
    await editor.getByLabel("Question", { exact: true }).fill("Which is the longest river in Kenya?");
    await editor.getByLabel("Correct answer", { exact: true }).fill("Tana");
    await editor.getByLabel("Wrong answer 1", { exact: true }).fill("Athi");
    await editor.getByLabel("Wrong answer 2", { exact: true }).fill("Nzoia");
    await editor.getByLabel("Wrong answer 3", { exact: true }).fill("Ewaso Ng'iro");
    await editor.getByRole("button", { name: "Save and finish round" }).click();
    await expect(editor).toBeHidden();
    await expect(host.getByText("Every round is full and reviewed.")).toBeVisible();
    await expectNoAxeViolations(host, "night plan with a full round");
  });

  let pin = "";
  await test.step("start the night", async () => {
    await host.goto("/nights");
    // A failed earlier run can leave its test game running; end it (only ever an "E2E Pub" game).
    await host.getByRole("heading", { level: 1 }).first().waitFor();
    const leftover = host.getByRole("heading", { level: 1, name: /^E2E Pub / });
    if (await leftover.count()) {
      await host.getByRole("button", { name: "End without saving" }).click();
      await host.getByRole("alertdialog").getByRole("button", { name: "End quiz" }).click();
      await expect(host.getByRole("heading", { level: 1, name: "Ready to go live" })).toBeVisible();
    }
    await host.getByRole("listitem").filter({ hasText: venue }).getByRole("button", { name: "Start this night" }).click();
    await expect(host.getByText("Game PIN for tonight")).toBeVisible();
    pin = /(\d{3}) (\d{3})/.exec((await host.getByText(/Game PIN \d{3} \d{3}/).textContent()) ?? "")!.slice(1).join("");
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
    await expect(brainiacs.getByRole("region", { name: "Question 1" }).getByText("Saved")).toBeVisible();
    await cheetahs.getByLabel("Answer to question 1").fill("Mombasa");
    await cheetahs.getByLabel("Answer to question 1").press("Enter");
    await expect(cheetahs.getByRole("region", { name: "Question 1" }).getByText("Saved")).toBeVisible();
    await expect(host.getByText("2 of 2 teams have answered.")).toBeVisible();
    await expectNoAxeViolations(host, "host controls during a question");
    await expectNoAxeViolations(brainiacs, "phone answering a question");

    await host.getByRole("button", { name: "Next question" }).click();
    await brainiacs.getByRole("button", { name: /\. Tana$/ }).click();
    await expect(brainiacs.getByRole("region", { name: "Question 2" }).getByText("Saved")).toBeVisible();
    await cheetahs.getByRole("button", { name: /\. Athi$/ }).click();
    await expect(cheetahs.getByRole("region", { name: "Question 2" }).getByText("Saved")).toBeVisible();

    await host.getByRole("button", { name: "End round and mark" }).click();
    await expect(host.getByText("Round 1 marked")).toBeVisible();
    await expectNoAxeViolations(host, "host controls after marking");
  });

  await test.step("a team flags a mark and the host awards it", async () => {
    await cheetahs.getByRole("tab", { name: /Past rounds/ }).click();
    await cheetahs.getByRole("button", { name: "Flag this mark" }).first().click();
    await cheetahs.getByLabel("What’s wrong with the mark?").fill("Mombasa was the capital once");
    await cheetahs.getByRole("button", { name: "Send flag" }).click();
    await expect(cheetahs.getByText("Flag sent")).toBeVisible();
    await expectNoAxeViolations(cheetahs, "phone past rounds with a flag");

    await host.getByRole("button", { name: "Finish quiz" }).click();
    await expect(host.getByText("Settle 1 flagged mark to unlock the final scores.")).toBeVisible();
    await host.getByLabel("Reply to Cheetahs (optional)").fill("Fair, have it");
    await host.getByRole("button", { name: "Award the point" }).click();
  });

  await test.step("final scores, then close the night", async () => {
    const scores = host.getByRole("region", { name: /Final scores/ }).or(host.locator("section", { hasText: "Final scores" }));
    await expect(scores.getByText("1. Brainiacs")).toBeVisible();
    await expect(scores.getByText("2. Cheetahs")).toBeVisible();
    await expect(brainiacs.getByText("2 pts")).toBeVisible();
    await expect(cheetahs.getByText("1 pts")).toBeVisible();
    await expectNoAxeViolations(host, "final scores");

    await host.getByRole("button", { name: "Announce winners and close the night" }).click();
    await expect(host.getByRole("heading", { name: "Ready to go live" })).toBeVisible();
    await brainiacs.reload();
    await expect(brainiacs.getByRole("heading", { name: "This game has ended" })).toBeVisible();
    await expect(brainiacs.getByRole("heading", { name: "Final results" })).toBeVisible();
    await brainiacs.getByText("Round 1: Geography").click();
    await expect(brainiacs.getByText("Correct answer").first()).toBeVisible();
    await expect(brainiacs.getByText("Tana").first()).toBeVisible();
    await expectNoAxeViolations(brainiacs, "phone after the game");
  });

  await test.step("the night is in Nights; delete it to clean up", async () => {
    await host.goto("/nights");
    await host.getByRole("link", { name: new RegExp(`${venue}|Geography`) }).first().click();
    await expect(host.getByText("What is the capital of Kenya?")).toBeVisible();
    await host.getByRole("button", { name: "Delete quiz" }).click();
    await host.getByRole("alertdialog").getByRole("button", { name: "Delete quiz" }).click();
    await expect(host).toHaveURL(/\/nights$/);
  });
});
