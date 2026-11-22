import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { ScreenContent } from "./ScreenContent";

describe("ScreenContent with no game running", () => {
  it("shows a waiting screen that tells the host how to start", () => {
    render(<ScreenContent view={null} />);
    expect(screen.getByRole("heading", { name: "The quiz starts soon" })).toBeInTheDocument();
    expect(screen.getByText("Waiting for the host")).toBeInTheDocument();
    const steps = screen.getAllByRole("listitem");
    expect(steps.map((step) => step.textContent)).toEqual([
      "1On your phone or laptop, open Go live",
      "2Start tonight’s night",
      "3The QR code and PIN appear here for teams to join",
    ]);
  });
});
