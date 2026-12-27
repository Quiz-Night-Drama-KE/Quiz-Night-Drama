import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { DiamondLoader } from "./DiamondLoader";

describe("DiamondLoader", () => {
  it("says what's loading, with the diamond's six panels kept from screen readers", () => {
    const { container } = render(<DiamondLoader label="Finding your game…" />);
    expect(screen.getByRole("status")).toHaveTextContent("Finding your game…");
    expect(container.querySelector("svg")).toHaveAttribute("aria-hidden", "true");
    expect(container.querySelectorAll("rect")).toHaveLength(6);
  });
});
