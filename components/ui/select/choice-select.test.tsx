import { render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { describe, expect, it, vi } from "vitest"
import { ChoiceSelect } from "./choice-select"
import { FiltersPopover } from "../popovers/filters-popover"
import { SearchField } from "../fields/search-field"

const options: ["new" | "az", string][] = [
  ["new", "Newest"],
  ["az", "A to Z"],
]

describe("ChoiceSelect", () => {
  it("always holds one of the options when Any isn't allowed", async () => {
    const onChange = vi.fn()
    render(<ChoiceSelect id="sort" label="Sort" value="new" options={options} onChange={onChange} />)
    const select = screen.getByRole("combobox", { name: "Sort" })
    expect(select).toHaveTextContent("Newest")
    await userEvent.click(select)
    expect(screen.queryByRole("option", { name: "Any sort" })).not.toBeInTheDocument()
    await userEvent.click(await screen.findByRole("option", { name: "A to Z" }))
    expect(onChange).toHaveBeenCalledWith("az")
  })

  it("starts with Any, which clears the filter, when Any is allowed", async () => {
    const onChange = vi.fn()
    render(<ChoiceSelect allowAny id="topic" label="Topic" value="az" options={options} onChange={onChange} />)
    await userEvent.click(screen.getByRole("combobox", { name: "Topic" }))
    await userEvent.click(await screen.findByRole("option", { name: "Any topic" }))
    expect(onChange).toHaveBeenCalledWith(undefined)
  })

  it("shows Any when the filter is off", () => {
    render(<ChoiceSelect allowAny id="topic" label="Topic" value={undefined} options={options} onChange={vi.fn()} />)
    expect(screen.getByRole("combobox", { name: "Topic" })).toHaveTextContent("Any topic")
  })
})

describe("SearchField", () => {
  it("is a labelled search box", async () => {
    const onChange = vi.fn()
    render(<SearchField id="q" label="Search by name" value="" onChange={onChange} />)
    const input = screen.getByRole("searchbox", { name: "Search by name" })
    await userEvent.type(input, "a")
    expect(onChange).toHaveBeenCalled()
  })
})

describe("FiltersPopover", () => {
  it("counts the filters that are on and opens its fields", async () => {
    render(
      <FiltersPopover activeCount={2}>
        <p>Fields</p>
      </FiltersPopover>,
    )
    const button = screen.getByRole("button", { name: /^Filters/ })
    expect(button).toHaveTextContent("2")
    await userEvent.click(button)
    expect(await screen.findByText("Fields")).toBeInTheDocument()
  })

  it("shows no count when nothing is on", () => {
    render(<FiltersPopover activeCount={0}>x</FiltersPopover>)
    expect(screen.getByRole("button", { name: "Filters" })).toBeInTheDocument()
  })
})
