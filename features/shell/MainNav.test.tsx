import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { TabBarLinks, TopNavLinks } from "./MainNav";

describe("Main navigation", () => {
  it("has Quiz nights, Venues and Library, with no Go live page: nights go live from their card", () => {
    render(<TopNavLinks pathname="/plan" />);
    expect(screen.getAllByRole("link").map((link) => link.textContent)).toEqual(["Quiz nights", "Venues", "Library"]);
    expect(screen.getByRole("link", { name: "Quiz nights" })).toHaveAttribute("aria-current", "page");
  });

  it("adds Live now, leading back to the running game, only while one is live", () => {
    render(<TopNavLinks pathname="/plan" isLive />);
    expect(screen.getAllByRole("link").map((link) => link.textContent)).toEqual(["Quiz nights", "Live now (game running)", "Venues", "Library"]);
    expect(screen.getByRole("link", { name: /Live now\s*\(game running\)/ })).toHaveAttribute("href", "/live/game");
  });

  it("shows the same live marker in the phone tab bar", () => {
    render(<TabBarLinks pathname="/plan" isLive />);
    const nav = screen.getByRole("navigation", { name: "Main" });
    expect(within(nav).getByRole("link", { name: /Live now\s*\(game running\)/ })).toHaveAttribute("href", "/live/game");
  });
});

describe("Live now dot", () => {
  it("turns pink on the selected (indigo) tab so it stays visible, and is magenta otherwise", () => {
    const { unmount } = render(<TopNavLinks pathname="/live/game" isLive />);
    const selected = screen.getByRole("link", { name: /Live now/ }).querySelector("[data-slot=live-dot]");
    expect(selected?.className).toContain("bg-pink-500");
    unmount();
    render(<TopNavLinks pathname="/plan" isLive />);
    const unselected = screen.getByRole("link", { name: /Live now/ }).querySelector("[data-slot=live-dot]");
    expect(unselected?.className).toContain("bg-magenta-700");
  });
});
