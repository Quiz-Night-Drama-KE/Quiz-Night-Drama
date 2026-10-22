import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { ErrorState } from "./ErrorState";

describe("ErrorState", () => {
  it("says what happened, offers a retry and a way home, and shows the error reference", async () => {
    const retry = vi.fn();
    const consoleError = vi.spyOn(console, "error").mockImplementation(() => {});
    render(<ErrorState error={Object.assign(new Error("boom"), { digest: "abc123" })} retry={retry} message="Everything you’ve saved is safe." home={{ href: "/plan", label: "Go to Plan" }} />);
    expect(screen.getByRole("alert")).toHaveTextContent("Everything you’ve saved is safe.");
    expect(screen.getByRole("link", { name: "Go to Plan" })).toHaveAttribute("href", "/plan");
    expect(screen.getByText("Error reference: abc123")).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Try again" }));
    expect(retry).toHaveBeenCalled();
    expect(consoleError).toHaveBeenCalled();
    consoleError.mockRestore();
  });
});
