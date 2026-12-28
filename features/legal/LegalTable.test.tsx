import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { LegalTable } from "./LegalTable";

describe("LegalTable", () => {
  it("stays a table for screen readers and labels each value for phones, where rows are stacked", () => {
    render(<LegalTable label="Providers" columns={["Provider", "What for"]} rows={[{ key: "a", cells: ["Vercel", "Hosting the app"] }]} />);
    const table = screen.getByRole("table", { name: "Providers" });
    expect(within(table).getAllByRole("columnheader").map((header) => header.textContent)).toEqual(["Provider", "What for"]);
    const [name, purpose] = within(table).getAllByRole("cell");
    expect(name).toHaveTextContent(/^Vercel$/);
    expect(purpose.closest("tr")).toHaveClass("max-[639px]:grid");
    expect(within(purpose).getByText("What for")).toHaveAttribute("aria-hidden", "true");
    expect(within(purpose).getByText("What for")).toHaveClass("min-[640px]:hidden");
  });
});
