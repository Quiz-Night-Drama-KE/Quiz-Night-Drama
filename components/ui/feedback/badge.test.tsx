import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { Chip } from "./badge";

describe("Chip", () => {
  it("renders its label, so colour is never the only signal", () => {
    render(<Chip variant="warning">3 to review</Chip>);
    expect(screen.getByText("3 to review")).toBeInTheDocument();
  });
});
