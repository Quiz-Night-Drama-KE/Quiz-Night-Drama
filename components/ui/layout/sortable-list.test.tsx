import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { SortableList } from "./sortable-list";

const rounds = [
  { id: "a", topic: "Geography" },
  { id: "b", topic: "Music" },
  { id: "c", topic: "Sports" },
];

function renderList(onReorder: (ids: string[]) => Promise<string | undefined>) {
  return render(
    <SortableList
      items={rounds}
      itemLabel={(round) => `round ${round.topic}`}
      onReorder={onReorder}
      renderItem={(round, handle, position) => (
        <div>
          {handle}
          <span>
            {position}. {round.topic}
          </span>
        </div>
      )}
    />,
  );
}

const names = () => within(screen.getByRole("list")).getAllByRole("listitem").map((item) => item.textContent?.replace(/\s+/g, " ").trim());

/** dnd-kit's keyboard sensor measures layout, which jsdom doesn't do, so give each item a real-looking box. */
function giveItemsBoxes() {
  screen.getAllByRole("listitem").forEach((item, index) => {
    item.getBoundingClientRect = () => ({ x: 0, y: index * 60, top: index * 60, left: 0, bottom: index * 60 + 50, right: 300, width: 300, height: 50, toJSON: () => ({}) });
  });
}

describe("SortableList", () => {
  it("gives every item a labelled drag handle", () => {
    renderList(vi.fn());
    expect(screen.getByRole("button", { name: "Move round Music" })).toBeInTheDocument();
    expect(names()).toEqual(["1. Geography", "2. Music", "3. Sports"]);
  });

  it("reorders from the keyboard and saves the new order", async () => {
    const onReorder = vi.fn().mockResolvedValue(undefined);
    renderList(onReorder);
    giveItemsBoxes();
    screen.getByRole("button", { name: "Move round Geography" }).focus();
    await userEvent.keyboard("[Space]");
    await userEvent.keyboard("[ArrowDown]");
    await userEvent.keyboard("[Space]");
    await waitFor(() => expect(onReorder).toHaveBeenCalledWith(["b", "a", "c"]));
    expect(names()).toEqual(["1. Music", "2. Geography", "3. Sports"]);
  });

  it("puts the old order back and says why when saving fails", async () => {
    renderList(vi.fn().mockResolvedValue("The new order couldn’t be saved."));
    giveItemsBoxes();
    screen.getByRole("button", { name: "Move round Geography" }).focus();
    await userEvent.keyboard("[Space]");
    await userEvent.keyboard("[ArrowDown]");
    await userEvent.keyboard("[Space]");
    expect(await screen.findByRole("alert")).toHaveTextContent("The new order couldn’t be saved.");
    expect(names()).toEqual(["1. Geography", "2. Music", "3. Sports"]);
  });
});

describe("SortableList ids", () => {
  it("names its drag instructions with React's id, not the library's counter, so server and browser HTML match", async () => {
    const { render, screen } = await import("@testing-library/react")
    const { SortableList } = await import("./sortable-list")
    render(
      <SortableList items={[{ id: "a" }]} itemLabel={() => "a"} onReorder={async () => undefined} renderItem={(item, handle) => <span>{handle}{item.id}</span>} />,
    )
    const describedBy = screen.getByRole("button").getAttribute("aria-describedby") ?? ""
    // The library's own counter gives "DndDescribedBy-0", "-7"… which differ between server and browser.
    expect(describedBy).not.toMatch(/^DndDescribedBy-\d+$/)
    // It points at the hidden instructions, which still exist.
    expect(document.getElementById(describedBy)).toHaveTextContent(/press Space/)
  })
})
