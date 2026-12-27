import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { HowToPlay } from "./HowToPlay";

describe("HowToPlay", () => {
  it("is a plain list of the three steps, each with its own phone screen, until the story takes over", () => {
    render(<HowToPlay />);
    expect(screen.getByRole("heading", { name: "How to play" })).toBeInTheDocument();
    const steps = within(screen.getByRole("list")).getAllByRole("listitem");
    expect(steps.map((step) => step.querySelector("p")?.textContent)).toEqual(["1Enter the PIN", "2Name your team", "3Answer on your phone"]);
    expect(screen.getAllByRole("img")).toHaveLength(3);
  });
});
