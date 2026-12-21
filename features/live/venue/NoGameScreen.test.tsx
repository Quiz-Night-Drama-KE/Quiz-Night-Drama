import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { NoGameScreen } from "./NoGameScreen";

describe("NoGameScreen", () => {
  it("tells the host to open Nights and press Go live, with no steps for tabs that don't exist", () => {
    render(<NoGameScreen />);
    const steps = screen.getAllByRole("listitem").map((item) => item.textContent);
    expect(steps[0]).toContain("On your laptop, open Nights");
    expect(steps[1]).toContain("Press Go live on tonight’s quiz");
    expect(steps[2]).toContain("QR code and PIN");
    expect(screen.queryByText(/Start tonight/)).not.toBeInTheDocument();
  });
});
