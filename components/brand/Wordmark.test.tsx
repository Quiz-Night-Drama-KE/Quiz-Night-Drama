import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { Wordmark } from "./Wordmark";

describe("Wordmark", () => {
  it("is one image named Quiz Night Drama", () => {
    render(<Wordmark />);
    expect(screen.getByRole("img", { name: "Quiz Night Drama" })).toBeInTheDocument();
  });

  it("draws in solid ink for cream and white backgrounds, with no gradient", () => {
    render(<Wordmark tone="ink" />);
    const logo = screen.getByRole("img", { name: "Quiz Night Drama" });
    expect(logo.querySelector("linearGradient")).toBeNull();
    expect(logo.querySelector("rect[fill^='url']")).toBeNull();
    expect(logo).toHaveTextContent("DRAMA");
  });
});
