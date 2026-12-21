import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

vi.mock("@/features/live/actions", () => ({ startGame: vi.fn(async () => ({})) }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn(), refresh: vi.fn() }) }));
const exportNightResults = vi.fn(async (ids: string[]) => ({ sheets: ids.map((id) => ({ id, title: id, nightDate: "2026-11-20", rows: [["x"]] })) }));
vi.mock("../export/exportActions", () => ({ exportNightResults: (ids: string[]) => exportNightResults(ids) }));
const deleteNights = vi.fn(async (_ids: string[]) => ({}));
vi.mock("../actions", () => ({ deleteNights: (ids: string[]) => deleteNights(ids) }));
const saveResults = vi.fn(async () => {});
vi.mock("../export/exportFiles", () => ({ saveResults: (...args: unknown[]) => saveResults(...(args as [])) }));

const { QuizNightBrowser } = await import("./QuizNightBrowser");

const readiness = { plannedCount: 10, questionCount: 10, pendingCount: 0, shortRoundCount: 0, blocker: "", label: "Ready to go live", labelTone: "success" as const };
const nights = [
  { id: "d1", title: "Next Friday", venue: "", night_date: "2026-12-04", status: "draft" as const, readiness },
  { id: "p1", title: "Last Friday", venue: "", night_date: "2026-11-20", status: "played" as const, imported: false, questionCount: 40, percentCorrect: 55 },
  { id: "p2", title: "Two weeks ago", venue: "", night_date: "2026-11-13", status: "played" as const, imported: false, questionCount: 30, percentCorrect: null },
  { id: "i1", title: "Old pub quiz", venue: "", night_date: "2025-06-06", status: "played" as const, imported: true, questionCount: 50, percentCorrect: null },
];

const titles = () =>
  within(screen.getByRole("list", { name: "Quiz nights" }))
    .getAllByRole("link")
    .map((link) => link.textContent)
    .filter((text) => text !== "Resume");

/** Picks a status in the Filters popover. */
async function chooseStatus(label: string) {
  await userEvent.click(screen.getByRole("button", { name: /^Filters/ }));
  await userEvent.click(await screen.findByRole("combobox", { name: "Status" }));
  await userEvent.click(await screen.findByRole("option", { name: label }));
  await userEvent.keyboard("{Escape}");
}

describe("QuizNightBrowser", () => {
  it("shows every night in one list, drafts and past, imported ones included, newest first", () => {
    render(<QuizNightBrowser nights={nights} liveGameTitle={null} />);
    expect(screen.getByRole("status")).toHaveTextContent("4 nights");
    expect(titles()).toEqual(["Next Friday", "Last Friday", "Two weeks ago", "Old pub quiz"]);
    // No sections: one list, each night labelled with its status; an import says so.
    expect(screen.queryByRole("heading", { name: /Draft|Past/ })).not.toBeInTheDocument();
    expect(screen.getAllByText("Played")).toHaveLength(2);
    expect(screen.getAllByText("Imported")).toHaveLength(1);
    expect(screen.getByRole("link", { name: /Old pub quiz/ })).toHaveAttribute("href", expect.stringMatching(/\/i1$/));
    // Search and Filters, like Questions, with the List / Cards switch at the far end of the same row.
    const search = screen.getByRole("search", { name: "Search and filter your nights" });
    expect(within(search).getByRole("searchbox", { name: "Search by title" })).toBeInTheDocument();
    expect(within(search).getByRole("button", { name: "Filters" })).toBeInTheDocument();
    expect(within(search).getByRole("group", { name: "Show nights as" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /^(All|Upcoming|Past) \(/ })).not.toBeInTheDocument();
  });

  it("narrows to drafts or past nights from Filters, counting the filter on the button", async () => {
    render(<QuizNightBrowser nights={nights} liveGameTitle={null} />);
    await chooseStatus("Draft");
    expect(titles()).toEqual(["Next Friday"]);
    expect(screen.getByRole("button", { name: /^Filters/ })).toHaveTextContent("1");
    expect(screen.getByRole("button", { name: "Go live" })).toBeEnabled();
    await chooseStatus("Past");
    expect(titles()).toEqual(["Last Friday", "Two weeks ago", "Old pub quiz"]);
    expect(screen.getByRole("status")).toHaveTextContent("3 nights match");
  });

  it("filters by date from Filters", async () => {
    render(<QuizNightBrowser nights={nights} liveGameTitle={null} />);
    await userEvent.click(screen.getByRole("button", { name: /^Filters/ }));
    await userEvent.click(await screen.findByRole("button", { name: /^Date: All dates/ }));
    await userEvent.click(await screen.findByRole("button", { name: "2025" }));
    expect(titles()).toEqual(["Old pub quiz"]);
  });

  it("searches by title", async () => {
    render(<QuizNightBrowser nights={nights} liveGameTitle={null} />);
    await userEvent.type(screen.getByRole("searchbox", { name: "Search by title" }), "pub");
    expect(titles()).toEqual(["Old pub quiz"]);
    expect(screen.getByRole("status")).toHaveTextContent("1 night match");
    await userEvent.type(screen.getByRole("searchbox", { name: "Search by title" }), "zzz");
    expect(screen.getByText(/No nights match that title/)).toBeInTheDocument();
  });

  it("explains an empty filter", async () => {
    render(<QuizNightBrowser nights={[nights[0]]} liveGameTitle={null} />);
    await chooseStatus("Past");
    expect(screen.getByText(/No nights match these filters/)).toBeInTheDocument();
  });

  it("lines the status chips up in one column, whether or not a row has Go live", () => {
    render(<QuizNightBrowser nights={nights} liveGameTitle={null} />);
    const rows = within(screen.getByRole("list", { name: "Quiz nights" })).getAllByRole("listitem");
    // Each row ends with the same action slot, so the chip column starts at the same place.
    for (const row of rows) expect(row.querySelector(".w-28")).not.toBeNull();
  });
});

describe("QuizNightBrowser drafts and venues", () => {
  it("tags every draft Draft and shows 0 questions for an empty one", () => {
    render(<QuizNightBrowser nights={[{ id: "e1", title: "Empty night", venue: "Ballpoint", night_date: "2026-12-10", status: "draft" as const }, ...nights]} liveGameTitle={null} />);
    const row = screen.getByRole("link", { name: /Empty night/ }).closest("li") as HTMLElement;
    expect(row).toHaveTextContent("Draft");
    expect(row).toHaveTextContent("0 questions");
  });

  it("filters by venue, including nights with none", async () => {
    render(<QuizNightBrowser nights={[{ ...nights[1], id: "b1", title: "At Ballpoint", venue: "Ballpoint" }, ...nights]} liveGameTitle={null} />);
    await userEvent.click(screen.getByRole("button", { name: /^Filters/ }));
    await userEvent.click(await screen.findByRole("combobox", { name: "Venue" }));
    await userEvent.click(await screen.findByRole("option", { name: "Ballpoint" }));
    expect(titles()).toEqual(["At Ballpoint"]);
  });
});

describe("QuizNightBrowser with a night live", () => {
  const live = { id: "l1", title: "Tonight", venue: "", night_date: "2026-11-25", status: "live" as const, readiness };

  it("keeps the live night at the top of the list with Resume instead of Go live, and a Live now filter", async () => {
    render(<QuizNightBrowser nights={[live, nights[0]]} liveGameTitle="Tonight" />);
    expect(titles()).toEqual(["Tonight", "Next Friday"]);
    expect(screen.getByRole("link", { name: "Resume" })).toHaveAttribute("href", "/live/game");
    expect(screen.getByRole("link", { name: /Tonight/ })).toHaveAttribute("href", "/nights/l1");
    // The live night has no Go live; the draft's is disabled, with why printed under it.
    const goLive = screen.getByRole("button", { name: "Go live" });
    expect(goLive).toBeDisabled();
    expect(goLive).toHaveAccessibleDescription(/Tonight is live right now\. Only one night can run at a time: resume or end it first\./);
    expect(screen.getAllByText(/is live right now/)).toHaveLength(1);

    await chooseStatus("Live now");
    expect(titles()).toEqual(["Tonight"]);
  });

  it("has no Live now filter when nothing is live", async () => {
    render(<QuizNightBrowser nights={nights} liveGameTitle={null} />);
    await userEvent.click(screen.getByRole("button", { name: /^Filters/ }));
    await userEvent.click(await screen.findByRole("combobox", { name: "Status" }));
    expect(await screen.findByRole("option", { name: "Draft" })).toBeInTheDocument();
    expect(screen.queryByRole("option", { name: "Live now" })).not.toBeInTheDocument();
  });
});

describe("QuizNightBrowser selection and export", () => {
  const box = (title: string) => screen.queryByRole("checkbox", { name: `Select ${title}` });

  it("gives every night but the live one a tick box in the list and on cards", async () => {
    render(<QuizNightBrowser nights={[{ id: "l1", title: "Tonight", venue: "", night_date: "2026-11-25", status: "live" as const, readiness }, ...nights]} liveGameTitle="Tonight" />);
    expect(box("Last Friday")).toBeInTheDocument();
    expect(box("Next Friday")).toBeInTheDocument();
    expect(box("Tonight")).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Actions for Tonight" })).not.toBeInTheDocument();
    // What exporting covers sits behind an info icon, not in a line of text.
    expect(screen.queryByText("Only past nights have results to export.")).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "About exporting results" }));
    expect(await screen.findByText("Only past nights have results to export.")).toBeInTheDocument();
    await userEvent.keyboard("{Escape}");
    await userEvent.click(screen.getByRole("button", { name: "Cards" }));
    expect(box("Two weeks ago")).toBeInTheDocument();
    expect(box("Tonight")).not.toBeInTheDocument();
  });

  it("shows the actions in the list's header once a night is ticked, selects all nights, and clears", async () => {
    render(<QuizNightBrowser nights={nights} liveGameTitle={null} />);
    expect(screen.queryByText(/selected$/)).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Export" })).not.toBeInTheDocument();
    await userEvent.click(box("Last Friday")!);
    expect(screen.getByText("1 selected")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Export" })).toBeEnabled();

    await userEvent.click(screen.getByRole("checkbox", { name: "Select all nights" }));
    expect(screen.getByText("4 selected")).toBeInTheDocument();
    expect(box("Old pub quiz")).toBeChecked();

    await userEvent.click(screen.getByRole("button", { name: "Clear" }));
    expect(screen.queryByText(/selected$/)).not.toBeInTheDocument();
    expect(box("Last Friday")).not.toBeChecked();
  });

  it("selects every night, on later pages too", async () => {
    const many = Array.from({ length: 14 }, (_, index) => ({ ...nights[1], id: `n${index}`, title: `Night ${index}`, night_date: `2026-10-${String(index + 1).padStart(2, "0")}` }));
    render(<QuizNightBrowser nights={many} liveGameTitle={null} />);
    await userEvent.click(screen.getByRole("checkbox", { name: "Select all nights" }));
    expect(screen.getByText("14 selected")).toBeInTheDocument();
  });

  it("exports the ticked nights as Excel or CSV", async () => {
    render(<QuizNightBrowser nights={nights} liveGameTitle={null} />);
    await userEvent.click(box("Last Friday")!);
    await userEvent.click(box("Old pub quiz")!);
    await userEvent.click(screen.getByRole("button", { name: "Export" }));
    await userEvent.click(await screen.findByRole("menuitem", { name: "Export as CSV" }));
    expect(exportNightResults).toHaveBeenCalledWith(["p1", "i1"]);
    expect(saveResults).toHaveBeenCalledWith(expect.arrayContaining([expect.objectContaining({ id: "p1" })]), "csv");

    await userEvent.click(screen.getByRole("button", { name: "Export" }));
    await userEvent.click(await screen.findByRole("menuitem", { name: "Export as Excel" }));
    expect(saveResults).toHaveBeenLastCalledWith(expect.any(Array), "xlsx");
  });

  it("exports only the past nights ticked, and has nothing to export for drafts alone", async () => {
    render(<QuizNightBrowser nights={nights} liveGameTitle={null} />);
    await userEvent.click(box("Next Friday")!);
    expect(screen.getByRole("button", { name: "Export" })).toBeDisabled();
    await userEvent.click(box("Last Friday")!);
    await userEvent.click(screen.getByRole("button", { name: "Export" }));
    await userEvent.click(await screen.findByRole("menuitem", { name: "Export as CSV" }));
    expect(exportNightResults).toHaveBeenLastCalledWith(["p1"]);
  });

  it("deletes the ticked nights, with their questions, after asking", async () => {
    render(<QuizNightBrowser nights={nights} liveGameTitle={null} />);
    await userEvent.click(box("Next Friday")!);
    await userEvent.click(box("Last Friday")!);
    await userEvent.click(screen.getByRole("button", { name: "Delete" }));
    const confirm = await screen.findByRole("alertdialog", { name: "Delete 2 nights?" });
    expect(confirm).toHaveTextContent("rounds, questions and results");
    await userEvent.click(within(confirm).getByRole("button", { name: "Delete 2 nights" }));
    expect(deleteNights).toHaveBeenLastCalledWith(["d1", "p1"]);
  });

  it("deletes one night from its ⋮ menu", async () => {
    render(<QuizNightBrowser nights={nights} liveGameTitle={null} />);
    await userEvent.click(screen.getByRole("button", { name: "Actions for Last Friday" }));
    await userEvent.click(await screen.findByRole("menuitem", { name: "Delete" }));
    const confirm = await screen.findByRole("alertdialog", { name: "Delete “Last Friday”?" });
    expect(confirm).toHaveTextContent("its 40 questions, with their results");
    await userEvent.click(within(confirm).getByRole("button", { name: "Delete night" }));
    expect(deleteNights).toHaveBeenLastCalledWith(["p1"]);
  });

  it("shows why an export failed", async () => {
    exportNightResults.mockResolvedValueOnce({ error: "The results couldn’t be loaded. Try again." } as never);
    render(<QuizNightBrowser nights={nights} liveGameTitle={null} />);
    await userEvent.click(box("Last Friday")!);
    await userEvent.click(screen.getByRole("button", { name: "Export" }));
    await userEvent.click(await screen.findByRole("menuitem", { name: "Export as CSV" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("The results couldn’t be loaded");
  });
});
