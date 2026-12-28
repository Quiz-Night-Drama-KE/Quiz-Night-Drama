import { act, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { RoundResults } from "@/lib/live/scoring";
import { RoundResultsTable, SCREEN_PAGE_MS, SCREEN_PAGE_SIZE } from "./RoundResultsTable";

const results: RoundResults = {
  roundNumber: 1,
  topic: "Music",
  questionCount: 3,
  isFinalRound: false,
  rows: [
    { teamId: "a", name: "Brainiacs", rank: 1, results: ["correct", "correct", "wrong"], roundScore: 2, total: 5 },
    { teamId: "b", name: "Cheetahs", rank: 2, results: ["wrong", "none", "correct"], roundScore: 1, total: 6 },
  ],
};

function manyTeams(count: number): RoundResults {
  return {
    ...results,
    rows: Array.from({ length: count }, (_, index) => ({ teamId: `t${index}`, name: `Team ${index + 1}`, rank: index + 1, results: ["wrong", "wrong", "wrong"], roundScore: 0, total: 0 })),
  };
}

function preferReducedMotion(matches: boolean) {
  vi.stubGlobal("matchMedia", (query: string) => ({ matches, media: query, addEventListener: () => {}, removeEventListener: () => {} }));
}

afterEach(() => {
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

describe("RoundResultsTable", () => {
  it("has a column per question, the round score and the running total", () => {
    render(<RoundResultsTable results={results} />);
    const headers = screen.getAllByRole("columnheader").map((header) => header.textContent);
    expect(headers).toEqual(["Rank", "Team", "Q1", "Q2", "Q3", "Round", "Total"]);
    const cheetahs = screen.getByRole("row", { name: /Cheetahs/ });
    expect(within(cheetahs).getAllByRole("cell").map((cell) => cell.textContent)).toEqual(["2", "wrong", "–no answer", "correct", "1", "6"]);
  });

  it("scrolls inside its own area on the host's phone, not on the venue screen", () => {
    const { rerender } = render(<RoundResultsTable results={results} />);
    expect(screen.getByRole("region", { name: "Round 2 scores" })).toHaveClass("relative", "overflow-x-auto");
    rerender(<RoundResultsTable results={results} variant="screen" />);
    expect(screen.queryByRole("region")).not.toBeInTheDocument();
  });

  it("hides the total after the final round", () => {
    render(<RoundResultsTable results={{ ...results, isFinalRound: true, rows: results.rows.map((row) => ({ ...row, total: null })) }} />);
    expect(screen.queryByRole("columnheader", { name: "Total" })).not.toBeInTheDocument();
    expect(within(screen.getByRole("row", { name: /Brainiacs/ })).getAllByRole("cell")).toHaveLength(5);
  });

  it("pages through long lists on the venue screen", () => {
    preferReducedMotion(false);
    vi.useFakeTimers();
    render(<RoundResultsTable results={manyTeams(SCREEN_PAGE_SIZE + 2)} variant="screen" />);
    expect(screen.getByText("Page 1 of 2")).toBeInTheDocument();
    expect(screen.getByRole("rowheader", { name: "Team 1" })).toBeInTheDocument();
    expect(screen.queryByRole("rowheader", { name: `Team ${SCREEN_PAGE_SIZE + 1}` })).not.toBeInTheDocument();
    act(() => vi.advanceTimersByTime(SCREEN_PAGE_MS));
    expect(screen.getByText("Page 2 of 2")).toBeInTheDocument();
    expect(screen.getByRole("rowheader", { name: `Team ${SCREEN_PAGE_SIZE + 1}` })).toBeInTheDocument();
  });

  it("shows every team in one scrollable list instead of paging under reduced motion", () => {
    preferReducedMotion(true);
    render(<RoundResultsTable results={manyTeams(SCREEN_PAGE_SIZE + 2)} variant="screen" />);
    expect(screen.queryByText(/Page 1 of/)).not.toBeInTheDocument();
    expect(screen.getAllByRole("rowheader")).toHaveLength(SCREEN_PAGE_SIZE + 2);
  });
});
