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

  it("switches between cards and list, keeps every list on the page in step, and remembers the choice", async () => {
    const { unmount } = render(
      <>
        <Page page="plan" />
        <Follower page="plan" />
      </>,
    )
    expect(screen.getByText("Showing cards")).toBeInTheDocument()
    await userEvent.click(screen.getByRole("button", { name: "List" }))
    expect(screen.getByText("Showing list")).toBeInTheDocument()
    expect(screen.getByText("Follower list")).toBeInTheDocument()
    expect(screen.getByRole("button", { name: "List" })).toHaveAttribute("aria-pressed", "true")
    unmount()

    render(<Page page="plan" />)
    expect(screen.getByText("Showing list")).toBeInTheDocument()
  })

  it("remembers each page separately", async () => {
    render(<Page page="plan" />)
    await userEvent.click(screen.getByRole("button", { name: "List" }))
    render(<Page page="library" />)
    expect(screen.getAllByText(/Showing/).map((node) => node.textContent)).toEqual(["Showing list", "Showing cards"])
  })
})
