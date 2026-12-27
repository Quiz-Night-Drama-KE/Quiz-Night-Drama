import { render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { FinalPlace, ordinal } from "./FinalPlace";

const confetti = vi.hoisted(() => vi.fn());
vi.mock("canvas-confetti", () => ({ default: confetti }));
beforeEach(() => confetti.mockClear());

describe("FinalPlace", () => {
  it("writes ordinals", () => {
    expect([1, 2, 3, 4, 11, 12, 13, 22].map(ordinal)).toEqual(["1st", "2nd", "3rd", "4th", "11th", "12th", "13th", "22nd"]);
  });

  it("gives the winners the trophy and confetti, with the place as the hero", async () => {
    render(<FinalPlace rank={1} teamCount={8} score={24} />);
    expect(screen.getByText("Winners! The night is yours.")).toBeInTheDocument();
    expect(screen.getByText("1st")).toHaveClass("text-[3.5rem]");
    expect(screen.getByText("24 points")).toBeInTheDocument();
    // Brand colours, and nothing for people who prefer less motion.
    await waitFor(() => expect(confetti).toHaveBeenCalledWith(expect.objectContaining({ disableForReducedMotion: true, colors: expect.any(Array) })));
  });

  it("gives second and third a podium line, without confetti", async () => {
    render(<FinalPlace rank={2} teamCount={8} score={20} />);
    expect(screen.getByText("So close. A brilliant second place.")).toBeInTheDocument();
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(confetti).not.toHaveBeenCalled();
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
