import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { AuthShell } from "./AuthShell";

const path = vi.hoisted(() => ({ current: "/login" }));
vi.mock("next/navigation", () => ({ usePathname: () => path.current }));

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

  it.each(["/login", "/signup", "/forgot-password"])("has a visible Home link to the landing page on %s", (pathname) => {
    path.current = pathname;
    render(<AuthShell>form</AuthShell>);
    const home = screen.getByRole("link", { name: "Home" });
    expect(home).toHaveAttribute("href", "/");
    expect(home).toHaveTextContent("Home");
  });

  it.each(["/reset-password", "/welcome"])("hides Home on %s, where the person is part-way through setting up", (pathname) => {
    path.current = pathname;
    render(<AuthShell>form</AuthShell>);
    expect(screen.queryByRole("link", { name: "Home" })).not.toBeInTheDocument();
  });
});
