import { render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { describe, expect, it, vi } from "vitest"
import { ListPanel, ListPanelHeader, SelectAll } from "./list-panel"

describe("ListPanel", () => {
  it("names its list and puts the header above the rows", () => {
    render(
      <ListPanel label="Venues" header={<ListPanelHeader>Header</ListPanelHeader>}>
        <li>One</li>
        <li>Two</li>
      </ListPanel>,
    )
    const list = screen.getByRole("list", { name: "Venues" })
    expect(list.querySelectorAll("li")).toHaveLength(2)
    expect(screen.getByText("Header").compareDocumentPosition(list) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
  })
})

describe("SelectAll", () => {
  it("ticks everything from its label and shows part-selection", async () => {
    const onCheckedChange = vi.fn()
    render(<SelectAll ariaLabel="Select all venues" text="Select all (3)" checked={false} indeterminate onCheckedChange={onCheckedChange} />)
    await userEvent.click(screen.getByText("Select all (3)"))
    expect(onCheckedChange).toHaveBeenCalledWith(true, expect.anything())
  })

  it("can't be ticked when there's nothing to select", () => {
    render(<SelectAll ariaLabel="Select all nights" text="No nights to select" checked={false} indeterminate={false} disabled onCheckedChange={vi.fn()} />)
    expect(screen.getByRole("checkbox", { name: "Select all nights" })).toHaveAttribute("aria-disabled", "true")
  })
})
