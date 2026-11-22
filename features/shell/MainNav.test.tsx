import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { TabBarLinks, TopNavLinks } from "./MainNav";

describe("Main navigation", () => {
  it("always has the same three tabs: a running game shows in the header, not as a tab", () => {
    render(<TopNavLinks pathname="/plan" />);
    expect(screen.getAllByRole("link").map((link) => link.textContent)).toEqual(["Quiz nights", "Venues", "Library"]);
    expect(screen.getByRole("link", { name: "Quiz nights" })).toHaveAttribute("aria-current", "page");
  });

  it("has the same tabs in the phone tab bar", () => {
    render(<TabBarLinks pathname="/venues" />);
    const nav = screen.getByRole("navigation", { name: "Main" });
    expect(within(nav).getAllByRole("link").map((link) => link.textContent)).toEqual(["Quiz nights", "Venues", "Library"]);
    expect(within(nav).getByRole("link", { name: "Venues" })).toHaveAttribute("aria-current", "page");
  });
});
