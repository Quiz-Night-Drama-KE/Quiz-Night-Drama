import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { FinalPlace, ordinal } from "./FinalPlace";

describe("FinalPlace", () => {
  it("writes ordinals", () => {
    expect([1, 2, 3, 4, 11, 12, 13, 22].map(ordinal)).toEqual(["1st", "2nd", "3rd", "4th", "11th", "12th", "13th", "22nd"]);
  });

  it("gives the winners the trophy and confetti, with the place as the hero", () => {
    const { container } = render(<FinalPlace rank={1} teamCount={8} score={24} />);
    expect(screen.getByText("Winners! The night is yours.")).toBeInTheDocument();
    expect(screen.getByText("1st")).toHaveClass("text-[3.5rem]");
    expect(screen.getByText("24 points")).toBeInTheDocument();
    expect(container.querySelector(".motion-safe\\:block")).not.toBeNull();
  });

  it("gives second and third a podium line, without confetti", () => {
    const { container } = render(<FinalPlace rank={2} teamCount={8} score={20} />);
    expect(screen.getByText("So close. A brilliant second place.")).toBeInTheDocument();
    expect(container.querySelector(".motion-safe\\:block")).toBeNull();
  });

  it("thanks everyone else warmly", () => {
    render(<FinalPlace rank={6} teamCount={8} score={1} />);
    expect(screen.getByText("Thanks for playing. See you at the next quiz night!")).toBeInTheDocument();
    expect(screen.getByText("1 point")).toBeInTheDocument();
  });

  it("falls back when there's no final place", () => {
    render(<FinalPlace rank={null} teamCount={null} score={5} />);
    expect(screen.getByText("Thanks for playing! Your host has the final standings.")).toBeInTheDocument();
  });
});
