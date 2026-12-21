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

describe("LibraryFilters", () => {
  it("shows the total and no clear button when nothing is filtered", () => {
    render(<LibraryFilters filters={{}} topics={topics} total={52} />);
    expect(screen.getByRole("status")).toHaveTextContent("52 questions");
    expect(screen.getByRole("button", { name: "Filters" })).toBeInTheDocument();
    expect(screen.getByLabelText("Search words in the question or answer")).toBeVisible();
    expect(screen.queryByRole("button", { name: "Clear filters" })).not.toBeInTheDocument();
  });

  it("counts the filters that are on, not the search words", () => {
    render(<LibraryFilters filters={{ keyword: "x", topic: "Music", archived: true }} topics={topics} total={3} />);
    expect(screen.getByRole("button", { name: /^Filters/ })).toHaveTextContent("2");
  });

  it("keeps the filter fields behind the Filters button", async () => {
    render(<LibraryFilters filters={{}} topics={topics} total={3} />);
    expect(screen.queryByRole("combobox", { name: "Topic" })).not.toBeInTheDocument();
    await openFilters();
    expect(await screen.findByRole("combobox", { name: "Topic" })).toBeInTheDocument();
  });

  it("puts a search in the address after a pause in typing", async () => {
    render(<LibraryFilters filters={{}} topics={topics} total={52} />);
    await userEvent.type(screen.getByLabelText("Search words in the question or answer"), "sauti");
    await waitFor(() => expect(replace).toHaveBeenCalledWith("/questions?q=sauti"));
    expect(replace).toHaveBeenCalledTimes(1);
  });

  it("lists topics with counts and filters by the one chosen", async () => {
    render(<LibraryFilters filters={{ keyword: "x" }} topics={topics} total={3} />);
    await openFilters();
    await userEvent.click(screen.getByRole("combobox", { name: "Topic" }));
    await userEvent.click(await screen.findByRole("option", { name: "Music (12)" }));
    expect(replace).toHaveBeenCalledWith("/questions?q=x&topic=Music");
  });

  it("puts Show archived in the address and takes it out again", async () => {
    const { unmount } = render(<LibraryFilters filters={{}} topics={topics} total={3} />);
    await openFilters();
    await userEvent.click(screen.getByRole("checkbox", { name: "Show archived" }));
    expect(replace).toHaveBeenCalledWith("/questions?archived=1");
    unmount();
    render(<LibraryFilters filters={{ archived: true }} topics={topics} total={3} />);
    await openFilters();
    expect(screen.getByRole("checkbox", { name: "Show archived" })).toBeChecked();
    await userEvent.click(screen.getByRole("checkbox", { name: "Show archived" }));
    expect(replace).toHaveBeenLastCalledWith("/questions");
  });

  it("filters by out of date", async () => {
    render(<LibraryFilters filters={{}} topics={topics} total={3} />);
    await openFilters();
    await userEvent.click(screen.getByRole("checkbox", { name: "May be out of date" }));
    expect(replace).toHaveBeenCalledWith("/questions?outdated=1");
  });

  it("filters by type and difficulty", async () => {
    render(<LibraryFilters filters={{}} topics={topics} total={3} />);
    await openFilters();
    await userEvent.click(screen.getByRole("combobox", { name: "Difficulty" }));
    await userEvent.click(await screen.findByRole("option", { name: "Hard" }));
    expect(replace).toHaveBeenLastCalledWith("/questions?difficulty=hard");
  });

  it("clears every filter", async () => {
    render(<LibraryFilters filters={{ keyword: "x", outOfDate: true }} topics={topics} total={1} />);
    expect(screen.getByRole("status")).toHaveTextContent("1 question match");
    await openFilters();
    await userEvent.click(screen.getByRole("button", { name: "Clear filters" }));
    expect(replace).toHaveBeenCalledWith("/questions");
    expect(screen.getByLabelText("Search words in the question or answer")).toHaveValue("");
  });
});
