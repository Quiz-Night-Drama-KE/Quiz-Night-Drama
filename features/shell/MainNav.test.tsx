import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { TabBarLinks, TopNavLinks } from "./MainNav";

describe("Main navigation", () => {
  it("has Plan, Venues and Library, with no Go live page: nights go live from their Plan card", () => {
    render(<TopNavLinks pathname="/plan" />);
    expect(screen.getAllByRole("link").map((link) => link.textContent)).toEqual(["Plan", "Venues", "Library"]);
    expect(screen.getByRole("link", { name: "Plan" })).toHaveAttribute("aria-current", "page");
  });

  it("adds Live now, leading back to the running game, only while one is live", () => {
    render(<TopNavLinks pathname="/plan" isLive />);
    expect(screen.getAllByRole("link").map((link) => link.textContent)).toEqual(["Plan", "Live now (game running)", "Venues", "Library"]);
    expect(screen.getByRole("link", { name: /Live now\s*\(game running\)/ })).toHaveAttribute("href", "/live/game");
  });

  it("shows the same live marker in the phone tab bar", () => {
    render(<TabBarLinks pathname="/plan" isLive />);
    const nav = screen.getByRole("navigation", { name: "Main" });
    expect(within(nav).getByRole("link", { name: /Live now\s*\(game running\)/ })).toHaveAttribute("href", "/live/game");
  });
});
