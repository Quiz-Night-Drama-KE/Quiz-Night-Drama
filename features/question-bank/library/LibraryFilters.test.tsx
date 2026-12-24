import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { LibraryFilters, totalLabel } from "./LibraryFilters";

const replace = vi.fn();
vi.mock("next/navigation", () => ({ useRouter: () => ({ replace }) }));

const topics = [
  { name: "Geography", count: 40 },
  { name: "Music", count: 12 },
];

beforeEach(() => vi.clearAllMocks());

/** Opens the Filters popover. */
async function openFilters() {
  await userEvent.click(screen.getByRole("button", { name: /^Filters/ }));
}

describe("totalLabel", () => {
  it("counts questions", () => {
    expect(totalLabel(1, false)).toBe("1 question");
    expect(totalLabel(24, false)).toBe("24 questions");
    expect(totalLabel(24, true)).toBe("24 questions match");
  });
});

const counts = { all: 52, outOfDate: 4, archived: 7 };

describe("LibraryFilters", () => {
  it("shows the view tabs with counts, the total, and no Clear all when nothing is filtered", () => {
    render(<LibraryFilters filters={{}} topics={topics} total={52} counts={counts} />);
    expect(screen.getAllByRole("tab").map((tab) => tab.textContent)).toEqual(["All (52)", "May be out of date (4)", "Archived (7)"]);
    expect(screen.getByRole("tab", { name: "All (52)" })).toHaveAttribute("aria-selected", "true");
    expect(screen.getByRole("status")).toHaveTextContent("52 questions");
    expect(screen.getByLabelText("Search questions and answers")).toBeVisible();
    expect(screen.queryByRole("button", { name: "Clear all" })).not.toBeInTheDocument();
  });

  it("switches views through the address", async () => {
    render(<LibraryFilters filters={{}} topics={topics} total={52} counts={counts} />);
    await userEvent.click(screen.getByRole("tab", { name: "May be out of date (4)" }));
    expect(replace).toHaveBeenLastCalledWith("/questions?outdated=1");
    await userEvent.click(screen.getByRole("tab", { name: "Archived (7)" }));
    expect(replace).toHaveBeenLastCalledWith("/questions?archived=1");
  });

  it("counts the filters that are on, not the search words or the view", () => {
    render(<LibraryFilters filters={{ keyword: "x", topic: "Music", archived: true }} topics={topics} total={3} counts={counts} />);
    expect(screen.getByRole("button", { name: /^Filters/ })).toHaveTextContent("1");
  });

  it("shows each filter that's on as a chip that removes it", async () => {
    render(<LibraryFilters filters={{ topic: "Music", difficulty: "hard" }} topics={topics} total={3} counts={counts} />);
    await userEvent.click(screen.getByRole("button", { name: "Remove Topic: Music" }));
    expect(replace).toHaveBeenLastCalledWith("/questions?difficulty=hard");
  });

  it("keeps the filter fields behind the Filters button", async () => {
    render(<LibraryFilters filters={{}} topics={topics} total={3} counts={counts} />);
    expect(screen.queryByRole("combobox", { name: "Topic" })).not.toBeInTheDocument();
    await openFilters();
    expect(await screen.findByRole("combobox", { name: "Topic" })).toBeInTheDocument();
  });

  it("puts a search in the address after a pause in typing", async () => {
    render(<LibraryFilters filters={{}} topics={topics} total={52} counts={counts} />);
    await userEvent.type(screen.getByLabelText("Search questions and answers"), "sauti");
    await waitFor(() => expect(replace).toHaveBeenCalledWith("/questions?q=sauti"));
    expect(replace).toHaveBeenCalledTimes(1);
  });

  it("lists topics with counts and filters by the one chosen", async () => {
    render(<LibraryFilters filters={{ keyword: "x" }} topics={topics} total={3} counts={counts} />);
    await openFilters();
    await userEvent.click(screen.getByRole("combobox", { name: "Topic" }));
    await userEvent.click(await screen.findByRole("option", { name: "Music (12)" }));
    expect(replace).toHaveBeenCalledWith("/questions?q=x&topic=Music");
  });

  it("sorts through the address, from inside the Filters button", async () => {
    render(<LibraryFilters filters={{}} topics={topics} total={3} counts={counts} />);
    expect(screen.queryByRole("combobox", { name: "Sort" })).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: /^Filters/ }));
    await userEvent.click(screen.getByRole("combobox", { name: "Sort" }));
    await userEvent.click(await screen.findByRole("option", { name: "Hardest" }));
    expect(replace).toHaveBeenLastCalledWith("/questions?sort=hardest");
  });

  it("has no Type filter, since imported questions are nearly all Button", async () => {
    render(<LibraryFilters filters={{}} topics={topics} total={3} counts={counts} />);
    await openFilters();
    expect(await screen.findByRole("combobox", { name: "Topic" })).toBeInTheDocument();
    expect(screen.queryByRole("combobox", { name: "Type" })).not.toBeInTheDocument();
  });

  it("filters by difficulty", async () => {
    render(<LibraryFilters filters={{}} topics={topics} total={3} counts={counts} />);
    await openFilters();
    await userEvent.click(screen.getByRole("combobox", { name: "Difficulty" }));
    await userEvent.click(await screen.findByRole("option", { name: "Hard" }));
    expect(replace).toHaveBeenLastCalledWith("/questions?difficulty=hard");
  });

  it("clears the search and filters, keeping the view and order", async () => {
    render(<LibraryFilters filters={{ keyword: "x", topic: "Music", outOfDate: true, sort: "az" }} topics={topics} total={1} counts={counts} />);
    expect(screen.getByRole("status")).toHaveTextContent("1 question match");
    await userEvent.click(screen.getByRole("button", { name: "Clear all" }));
    expect(replace).toHaveBeenCalledWith("/questions?outdated=1&sort=az");
    expect(screen.getByLabelText("Search questions and answers")).toHaveValue("");
  });
});
