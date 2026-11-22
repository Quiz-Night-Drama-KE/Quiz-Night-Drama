import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { TabBarLinks, TopNavLinks } from "./MainNav";

describe("Main navigation", () => {
  it("links Go live to the Go live page when no game is running", () => {
    render(<TopNavLinks pathname="/plan" />);
    const goLive = screen.getByRole("link", { name: "Go live" });
    expect(goLive).toHaveAttribute("href", "/live");
    expect(screen.getByRole("link", { name: "Plan" })).toHaveAttribute("aria-current", "page");
  });

  it("marks Go live and leads straight back to the running game while one is live", () => {
    render(<TopNavLinks pathname="/plan" isLive />);
    expect(screen.getByRole("link", { name: /Go live\s*\(game running\)/ })).toHaveAttribute("href", "/live/game");
  });

  it("shows the same live marker in the phone tab bar", () => {
    render(<TabBarLinks pathname="/plan" isLive />);
    const nav = screen.getByRole("navigation", { name: "Main" });
    expect(within(nav).getByRole("link", { name: /Go live\s*\(game running\)/ })).toHaveAttribute("href", "/live/game");
  });

  it("has no Questions page in the navigation: searching past questions lives in the night plan", () => {
    render(<TopNavLinks pathname="/plan" />);
    expect(screen.getAllByRole("link").map((link) => link.textContent)).toEqual(["Plan", "Go live", "Venues", "Past quizzes"]);
  });
});
