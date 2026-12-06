import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { resetDismissalsForTests } from "./dismissals";
import { TOUR_DISMISSED_KEY, TOUR_STEPS, WelcomeTour } from "./WelcomeTour";

vi.mock("@/features/nights/actions", () => ({ createDemoNight: vi.fn(async () => ({ error: "" })) }));

beforeEach(() => {
  localStorage.clear();
  resetDismissalsForTests();
});

describe("WelcomeTour", () => {
  it("offers the tour or a skip, without showing the steps up front", async () => {
    render(<WelcomeTour />);
    expect(await screen.findByRole("button", { name: "Take the tour" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Skip" })).toBeInTheDocument();
    expect(screen.queryByText(TOUR_STEPS[0].body)).not.toBeInTheDocument();
  });

  it("walks one step at a time, forwards and back", async () => {
    const user = userEvent.setup();
    render(<WelcomeTour />);
    await user.click(await screen.findByRole("button", { name: "Take the tour" }));
    expect(screen.getByText(`Step 1 of ${TOUR_STEPS.length}`)).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: TOUR_STEPS[0].title })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Back" })).not.toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Next" }));
    expect(screen.getByText(`Step 2 of ${TOUR_STEPS.length}`)).toBeInTheDocument();
    expect(screen.getByText(TOUR_STEPS[1].body)).toBeInTheDocument();
    expect(screen.queryByText(TOUR_STEPS[0].body)).not.toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Back" }));
    expect(screen.getByText(TOUR_STEPS[0].body)).toBeInTheDocument();
  });

  it("ends on the demo night and Finish, which closes it for good", async () => {
    const user = userEvent.setup();
    const { unmount } = render(<WelcomeTour />);
    await user.click(await screen.findByRole("button", { name: "Take the tour" }));
    for (let step = 1; step < TOUR_STEPS.length; step++) {
      await user.click(screen.getByRole("button", { name: "Next" }));
    }
    expect(screen.getByRole("button", { name: "Try a demo night" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Skip tour" })).not.toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Finish" }));
    expect(screen.queryByRole("heading", { name: TOUR_STEPS.at(-1)!.title })).not.toBeInTheDocument();
    expect(localStorage.getItem(TOUR_DISMISSED_KEY)).toBe("1");

    unmount();
    render(<WelcomeTour />);
    expect(screen.queryByRole("button", { name: "Take the tour" })).not.toBeInTheDocument();
  });

  it("can be skipped from the offer or partway through", async () => {
    const user = userEvent.setup();
    render(<WelcomeTour />);
    await user.click(await screen.findByRole("button", { name: "Take the tour" }));
    await user.click(screen.getByRole("button", { name: "Next" }));
    await user.click(screen.getByRole("button", { name: "Skip tour" }));
    expect(screen.queryByText(/Step \d of/)).not.toBeInTheDocument();
    expect(localStorage.getItem(TOUR_DISMISSED_KEY)).toBe("1");
  });

  it("stays hidden for hosts who closed the old quiz.com guide", () => {
    localStorage.setItem(TOUR_DISMISSED_KEY, "1");
    render(<WelcomeTour />);
    expect(screen.queryByRole("button", { name: "Take the tour" })).not.toBeInTheDocument();
  });

  it("closes for this visit even when storage is blocked", async () => {
    const user = userEvent.setup();
    const setItem = vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("blocked");
    });
    render(<WelcomeTour />);
    await user.click(await screen.findByRole("button", { name: "Skip" }));
    expect(screen.queryByRole("button", { name: "Take the tour" })).not.toBeInTheDocument();
    setItem.mockRestore();
  });
});
