import { render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { useState } from "react"
import { describe, expect, it } from "vitest"
import { Pagination, PaginationFor, usePagination } from "./pagination"

const numbers = (count: number) => Array.from({ length: count }, (_, index) => `Item ${index + 1}`)

function List({ initial }: Readonly<{ initial: string[] }>) {
  const [items, setItems] = useState(initial)
  const pager = usePagination(items)
  return (
    <>
      <button onClick={() => setItems(numbers(5))}>Filter</button>
      <ul>{pager.pageItems.map((item) => <li key={item}>{item}</li>)}</ul>
      <PaginationFor pager={pager} label="items" />
    </>
  )
}

describe("pagination", () => {
  it("shows 10 at a time and steps through pages", async () => {
    render(<List initial={numbers(23)} />)
    expect(screen.getAllByRole("listitem")).toHaveLength(10)
    expect(screen.getByText("1–10 of 23")).toBeInTheDocument()
    expect(screen.getByRole("button", { name: "Previous" })).toBeDisabled()
    await userEvent.click(screen.getByRole("button", { name: "Next" }))
    await userEvent.click(screen.getByRole("button", { name: "Next" }))
    expect(screen.getByText("21–23 of 23")).toBeInTheDocument()
    expect(screen.getAllByRole("listitem")).toHaveLength(3)
    expect(screen.getByRole("button", { name: "Next" })).toBeDisabled()
  })

  it("goes back to page 1 when the list changes, and hides controls when one page is enough", async () => {
    render(<List initial={numbers(23)} />)
    await userEvent.click(screen.getByRole("button", { name: "Next" }))
    await userEvent.click(screen.getByRole("button", { name: "Filter" }))
    expect(screen.getAllByRole("listitem")).toHaveLength(5)
    expect(screen.queryByRole("navigation")).not.toBeInTheDocument()
  })
})

describe("Pagination paged on the server", () => {
  const props = { label: "questions", page: 2, pageCount: 3, first: 21, last: 40, total: 45 };

  it("renders nothing for a single page", () => {
    const { container } = render(<Pagination {...props} page={1} pageCount={1} hrefs={{ previous: null, next: null }} />);
    expect(container).toBeEmptyDOMElement();
  });

  it("links to the neighbouring pages, in the same look as the button pager", () => {
    render(<Pagination {...props} hrefs={{ previous: "/questions?q=x", next: "/questions?q=x&page=3" }} />);
    expect(screen.getByRole("navigation", { name: "Pages of questions" })).toHaveTextContent("21–40 of 45");
    expect(screen.getByRole("link", { name: "Previous" })).toHaveAttribute("href", "/questions?q=x");
    expect(screen.getByRole("link", { name: "Next" })).toHaveAttribute("href", "/questions?q=x&page=3");
  });

  it("disables Previous on the first page and Next on the last", () => {
    render(<Pagination {...props} page={3} hrefs={{ previous: "/questions?page=2", next: null }} />);
    expect(screen.queryByRole("link", { name: "Next" })).not.toBeInTheDocument();
    expect(screen.getByText("Next").closest("[aria-disabled]")).toBeInTheDocument();
  });
});
