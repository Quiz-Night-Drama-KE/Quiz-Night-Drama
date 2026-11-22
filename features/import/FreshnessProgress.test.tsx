import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { FreshnessProgress } from "./FreshnessProgress";

describe("FreshnessProgress", () => {
  it("shows how many questions AI has checked so far", () => {
    render(<FreshnessProgress checked={16} total={49} />);
    expect(screen.getByText("16 of 49 checked")).toBeInTheDocument();
    const bar = screen.getByRole("progressbar", { name: "Out-of-date check" });
    expect(bar).toHaveAttribute("aria-valuenow", "16");
    expect(bar).toHaveAttribute("aria-valuemax", "49");
  });
});
