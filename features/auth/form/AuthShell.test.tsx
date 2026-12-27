import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { AuthShell } from "./AuthShell";

describe("AuthShell", () => {
  it("shows the logo as a link home, and the page's form", () => {
    render(
      <AuthShell>
        <p>The form</p>
      </AuthShell>,
    );
    expect(screen.getByRole("link", { name: "Quiz Night Drama, home" })).toHaveAttribute("href", "/");
    expect(screen.getByText("The form")).toBeInTheDocument();
    expect(screen.getByText("Run quiz nights people talk about.")).toBeInTheDocument();
  });
});
