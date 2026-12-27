import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { OrganizationName } from "./OrganizationName";

describe("OrganizationName", () => {
  it("names the organization, for screen readers too", () => {
    render(<OrganizationName name="Nairobi Quiz Co." />);
    expect(screen.getByText("Nairobi Quiz Co.")).toBeVisible();
    expect(screen.getByText("Nairobi Quiz Co.").parentElement).toHaveTextContent("Organization: Nairobi Quiz Co.");
  });
});
