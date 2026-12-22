import { act, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { resetDismissalsForTests } from "./dismissals";
import { replayTour, resetTourForTests, tourDismissedKey, TOUR_STEPS, WelcomeTour } from "./WelcomeTour";

const USER_ID = "00000000-0000-4000-8000-000000000001";


beforeEach(() => {
  localStorage.clear();
  resetDismissalsForTests();
  resetTourForTests();
});

describe("WelcomeTour", () => {
  it("pops up for a new host at step 1, with a picture and only Next, no Skip", async () => {
    render(<WelcomeTour userId={USER_ID} />);
    expect(await screen.findByRole("dialog", { name: TOUR_STEPS[0].title })).toBeInTheDocument();
    expect(screen.getByText(TOUR_STEPS[0].body)).toBeInTheDocument();
    expect(screen.getByText(`1 of ${TOUR_STEPS.length}`)).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Skip" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Back" })).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Next" })).toBeInTheDocument();
    expect(screen.getByRole("dialog").querySelector("[aria-hidden] [data-avatar], [aria-hidden] svg")).not.toBeNull();
  });

  it("puts the way forward last, after Back", async () => {
    const user = userEvent.setup();
    render(<WelcomeTour userId={USER_ID} />);
    await user.click(await screen.findByRole("button", { name: "Next" }));
    const buttons = within(await screen.findByRole("dialog")).getAllByRole("button").map((button) => button.textContent);
    expect(buttons.indexOf("Next")).toBeGreaterThan(buttons.indexOf("Back"));
  });

  it("walks one step at a time, forwards and back", async () => {
    const user = userEvent.setup();
    render(<WelcomeTour userId={USER_ID} />);
    await user.click(await screen.findByRole("button", { name: "Next" }));
    expect(screen.getByText(`2 of ${TOUR_STEPS.length}`)).toBeInTheDocument();
    expect(screen.getByText(TOUR_STEPS[1].body)).toBeInTheDocument();
    expect(screen.queryByText(TOUR_STEPS[0].body)).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Skip" })).not.toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Back" }));
    expect(screen.getByText(TOUR_STEPS[0].body)).toBeInTheDocument();
  });

  it("ends on Get started, which closes it for good", async () => {
    const user = userEvent.setup();
    const { unmount } = render(<WelcomeTour userId={USER_ID} />);
    for (let step = 1; step < TOUR_STEPS.length; step++) {
      await user.click(await screen.findByRole("button", { name: "Next" }));
    }
    expect(screen.queryByRole("button", { name: "Next" })).not.toBeInTheDocument();
    const setup = screen.getByRole("button", { name: "Get started!" });

    await user.click(setup);
    expect(localStorage.getItem(tourDismissedKey(USER_ID))).toBe("1");
    unmount();
    render(<WelcomeTour userId={USER_ID} />);
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("can be closed from step 1 with the X", async () => {
    const user = userEvent.setup();
    render(<WelcomeTour userId={USER_ID} />);
    await user.click(await screen.findByRole("button", { name: /close/i }));
    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
    expect(localStorage.getItem(tourDismissedKey(USER_ID))).toBe("1");
  });

  it("closing the pop-up with Escape counts as skipping", async () => {
    const user = userEvent.setup();
    render(<WelcomeTour userId={USER_ID} />);
    await screen.findByRole("dialog");
    await user.keyboard("{Escape}");
    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
    expect(localStorage.getItem(tourDismissedKey(USER_ID))).toBe("1");
  });

  it("replays from step 1 when asked from the account menu", async () => {
    localStorage.setItem(tourDismissedKey(USER_ID), "1");
    render(<WelcomeTour userId={USER_ID} />);
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    act(() => replayTour(USER_ID));
    expect(await screen.findByText(`1 of ${TOUR_STEPS.length}`)).toBeInTheDocument();
    expect(screen.getByRole("dialog", { name: TOUR_STEPS[0].title })).toBeInTheDocument();
  });

  it("stays hidden for an account that already closed it", () => {
    localStorage.setItem(tourDismissedKey(USER_ID), "1");
    render(<WelcomeTour userId={USER_ID} />);
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("still pops up for a new account in a browser where someone else closed it", async () => {
    localStorage.setItem(tourDismissedKey("00000000-0000-4000-8000-000000000002"), "1");
    render(<WelcomeTour userId={USER_ID} />);
    expect(await screen.findByRole("dialog", { name: TOUR_STEPS[0].title })).toBeInTheDocument();
  });

  it("closes for this visit even when storage is blocked", async () => {
    const user = userEvent.setup();
    const setItem = vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("blocked");
    });
    render(<WelcomeTour userId={USER_ID} />);
    await user.click(await screen.findByRole("button", { name: /close/i }));
    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
    setItem.mockRestore();
  });
});
