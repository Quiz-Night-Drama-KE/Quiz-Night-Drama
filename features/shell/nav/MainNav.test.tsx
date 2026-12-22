import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { TabBarLinks, TopNavLinks } from "./MainNav";

describe("Main navigation", () => {
  it("always has the same four tabs: a running game shows in the header, not as a tab", () => {
    render(<TopNavLinks pathname="/nights/abc" />);
    expect(screen.getAllByRole("link").map((link) => link.textContent)).toEqual(["Nights", "Questions", "Venues", "Team"]);
    expect(screen.getByRole("link", { name: "Nights" })).toHaveAttribute("aria-current", "page");
  });

  it("has the same tabs in the phone tab bar", () => {
    render(<TabBarLinks pathname="/venues" />);
    const nav = screen.getByRole("navigation", { name: "Main" });
    expect(within(nav).getAllByRole("link").map((link) => link.textContent)).toEqual(["Nights", "Questions", "Venues", "Team"]);
    expect(within(nav).getByRole("link", { name: "Venues" })).toHaveAttribute("aria-current", "page");
  });

  it("leaves a gap in the middle of the phone tab bar for Create, with Team after Venues", () => {
    render(<TabBarLinks pathname="/users" />);
    const bar = screen.getByRole("navigation", { name: "Main" });
    expect([...bar.children].map((child) => child.textContent)).toEqual(["Nights", "Questions", "", "Venues", "Team"]);
    expect(screen.getByRole("link", { name: "Team" })).toHaveAttribute("aria-current", "page");
  });
});
