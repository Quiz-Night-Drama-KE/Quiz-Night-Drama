import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { NightCard } from "./NightCard";

const night = { id: "n1", title: "Friday quiz", venue: "Kilimani", night_date: "2026-11-01", status: "played" as const };

describe("NightCard links", () => {
  it("opens a night run in the app in Plan, and an imported quiz in Past quizzes", () => {
    const { rerender } = render(<NightCard night={{ ...night, imported: false }} />);
    expect(screen.getByRole("link")).toHaveAttribute("href", "/plan/n1");
    rerender(<NightCard night={{ ...night, imported: true }} />);
    expect(screen.getByRole("link")).toHaveAttribute("href", "/past-quizzes/n1");
  });
});
