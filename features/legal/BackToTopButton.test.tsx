import { fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { BackToTopButton } from "./BackToTopButton";

function scrollTo(y: number) {
  Object.defineProperty(window, "scrollY", { value: y, configurable: true });
  fireEvent.scroll(window);
}

describe("BackToTopButton", () => {
  afterEach(() => {
    scrollTo(0);
    vi.restoreAllMocks();
  });

  it("stays hidden and out of the tab order near the top", () => {
    render(<BackToTopButton />);
    const button = screen.getByTitle("Back to top");
    expect(button).toHaveAttribute("aria-hidden", "true");
    expect(button).toHaveAttribute("tabindex", "-1");
  });

  it("appears after scrolling down and scrolls back to the top", () => {
    const scroll = vi.spyOn(window, "scrollTo").mockImplementation(() => {});
    render(<BackToTopButton />);
    scrollTo(1200);
    const button = screen.getByRole("button", { name: "Back to top" });
    expect(button).toHaveAttribute("tabindex", "0");
    fireEvent.click(button);
    expect(scroll).toHaveBeenCalledWith(expect.objectContaining({ top: 0 }));
  });
});
