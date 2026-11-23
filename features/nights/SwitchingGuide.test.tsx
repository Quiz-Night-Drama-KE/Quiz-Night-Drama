import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { GUIDE_DISMISSED_KEY, resetGuideForTests, SwitchingGuide } from "./SwitchingGuide";

const createDemoNight = vi.fn<() => Promise<{ error: string }>>();
vi.mock("./actions", () => ({ createDemoNight: () => createDemoNight() }));

beforeEach(() => {
  localStorage.clear();
  resetGuideForTests();
  createDemoNight.mockReset();
});
afterEach(() => vi.restoreAllMocks());

describe("SwitchingGuide", () => {
  it("shows where things are and what's new", async () => {
    render(<SwitchingGuide />);
    expect(await screen.findByText("Coming from quiz.com?")).toBeInTheDocument();
    expect(screen.getByText("Game PIN:")).toBeInTheDocument();
    expect(screen.getByText(/Venue memory/)).toBeInTheDocument();
    expect(screen.getByText(/Double points/)).toBeInTheDocument();
  });

  it("is dismissed for good in this browser", async () => {
    const { unmount } = render(<SwitchingGuide />);
    await userEvent.click(await screen.findByRole("button", { name: "Dismiss" }));
    expect(screen.queryByText("Coming from quiz.com?")).not.toBeInTheDocument();
    expect(localStorage.getItem(GUIDE_DISMISSED_KEY)).toBe("1");
    unmount();

    render(<SwitchingGuide />);
    await waitFor(() => expect(screen.queryByText("Coming from quiz.com?")).not.toBeInTheDocument());
  });

  it("still works when storage is blocked", async () => {
    vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
      throw new Error("blocked");
    });
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("blocked");
    });
    render(<SwitchingGuide />);
    await userEvent.click(await screen.findByRole("button", { name: "Dismiss" }));
    expect(screen.queryByText("Coming from quiz.com?")).not.toBeInTheDocument();
  });

  it("starts the demo night and shows a failure", async () => {
    createDemoNight.mockResolvedValue({ error: "The demo night couldn’t be made. Try again." });
    render(<SwitchingGuide />);
    await userEvent.click(await screen.findByRole("button", { name: "Try a demo night" }));
    expect(createDemoNight).toHaveBeenCalledTimes(1);
    expect(await screen.findByRole("alert")).toHaveTextContent("The demo night couldn’t be made.");
  });
});
