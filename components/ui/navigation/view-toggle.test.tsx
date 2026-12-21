import { render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, describe, expect, it } from "vitest"
import { useViewMode, ViewToggle } from "./view-toggle"

function Page({ page }: Readonly<{ page: string }>) {
  const [view, setView] = useViewMode(page)
  return (
    <>
      <ViewToggle value={view} onChange={setView} label="Show as" />
      <p>Showing {view}</p>
    </>
  )
}

/** A second list on the same page, following the same switch without its own. */
function Follower({ page }: Readonly<{ page: string }>) {
  const [view] = useViewMode(page)
  return <p>Follower {view}</p>
}

describe("ViewToggle", () => {
  afterEach(() => localStorage.clear())

  it("starts on list, switches to cards, keeps every list on the page in step, and remembers the choice", async () => {
    const { unmount } = render(
      <>
        <Page page="plan" />
        <Follower page="plan" />
      </>,
    )
    expect(screen.getByText("Showing list")).toBeInTheDocument()
    expect(screen.getAllByRole("button").map((button) => button.getAttribute("aria-label"))).toEqual(["List", "Cards"])
    await userEvent.click(screen.getByRole("button", { name: "Cards" }))
    expect(screen.getByText("Showing cards")).toBeInTheDocument()
    expect(screen.getByText("Follower cards")).toBeInTheDocument()
    expect(screen.getByRole("button", { name: "Cards" })).toHaveAttribute("aria-pressed", "true")
    unmount()

    render(<Page page="plan" />)
    expect(screen.getByText("Showing cards")).toBeInTheDocument()
  })

  it("remembers each page separately", async () => {
    render(<Page page="plan" />)
    await userEvent.click(screen.getByRole("button", { name: "Cards" }))
    render(<Page page="library" />)
    expect(screen.getAllByText(/Showing/).map((node) => node.textContent)).toEqual(["Showing cards", "Showing list"])
  })
})
