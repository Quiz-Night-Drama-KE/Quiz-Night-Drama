import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { LibraryPager } from "./LibraryPager";

describe("LibraryPager", () => {
  it("renders nothing for a single page", () => {
    const { container } = render(<LibraryPager filters={{}} page={1} pageCount={1} pageSize={20} total={5} />);
    expect(container).toBeEmptyDOMElement();
  });

  it("links to the neighbouring pages, keeping the filters", () => {
    render(<LibraryPager filters={{ topic: "Music" }} page={2} pageCount={3} pageSize={20} total={45} />);
    expect(screen.getByText("Showing 21 to 40 of 45")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Previous" })).toHaveAttribute("href", "/questions?topic=Music");
    expect(screen.getByRole("link", { name: "Next" })).toHaveAttribute("href", "/questions?topic=Music&page=3");
  });

  it("disables Previous on the first page and Next on the last", () => {
    const { rerender } = render(<LibraryPager filters={{}} page={1} pageCount={2} pageSize={20} total={30} />);
    expect(screen.queryByRole("link", { name: "Previous" })).not.toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Next" })).toBeInTheDocument();
    rerender(<LibraryPager filters={{}} page={2} pageCount={2} pageSize={20} total={30} />);
    expect(screen.queryByRole("link", { name: "Next" })).not.toBeInTheDocument();
    expect(screen.getByText("Showing 21 to 30 of 30")).toBeInTheDocument();
  });
});
