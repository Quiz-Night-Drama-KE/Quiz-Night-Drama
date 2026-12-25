import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/features/live/actions", () => ({ startGame: vi.fn(async () => ({})) }));
const exportNightResults = vi.fn(async (ids: string[]) => ({ sheets: ids.map((id) => ({ id, title: id, nightDate: "2026-11-20", rows: [["x"]] })) }));
vi.mock("../export/exportActions", () => ({ exportNightResults: (ids: string[]) => exportNightResults(ids) }));
const deleteNights = vi.fn(async (_ids: string[]) => ({}));
vi.mock("../duplicateAction", () => ({ duplicateNight: vi.fn(async () => ({})) }));
vi.mock("../actions", () => ({ deleteNights: (ids: string[]) => deleteNights(ids) }));
const saveResults = vi.fn(async () => {});
vi.mock("../export/exportFiles", () => ({ saveResults: (...args: unknown[]) => saveResults(...(args as [])) }));

const replace = vi.fn();
vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn(), refresh: vi.fn(), replace }) }));

const { QuizNightBrowser: RealBrowser } = await import("./QuizNightBrowser");

type Props = Parameters<typeof RealBrowser>[0];

/** Played nights arrive as the server's page of Past; everything else is filtered here. */
function QuizNightBrowser({ nights: all, past, ...rest }: Readonly<Omit<Props, "past"> & { past?: Props["past"] }>) {
  const items = all.filter((night) => night.status === "played");
  return <RealBrowser {...rest} nights={all.filter((night) => night.status !== "played")} past={past ?? { items, total: items.length, page: 1, pageCount: 1 }} />;
}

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

/** Opens the Past tab. */
const openPast = () => userEvent.click(screen.getByRole("tab", { name: /^Past/ }));

beforeEach(() => replace.mockClear());

describe("QuizNightBrowser", () => {
  it("splits nights into Coming up and Past tabs, with counts", async () => {
    render(<QuizNightBrowser nights={nights} liveGameTitle={null} />);
    expect(screen.getByRole("tab", { name: "Coming up (1)" })).toHaveAttribute("aria-selected", "true");
    expect(screen.getByRole("tab", { name: "Past (3)" })).toBeInTheDocument();
    expect(titles()).toEqual(["Next Friday"]);
    await openPast();
    expect(titles()).toEqual(["Last Friday", "Two weeks ago", "Old pub quiz"]);
    expect(screen.getAllByText("Played")).toHaveLength(2);
    expect(screen.getAllByText("Imported")).toHaveLength(1);
    expect(screen.getByRole("link", { name: /Old pub quiz/ })).toHaveAttribute("href", expect.stringMatching(/\/i1$/));
    const search = screen.getByRole("search", { name: "Search and filter your nights" });
    expect(within(search).getByRole("searchbox", { name: "Search by title or venue" })).toBeInTheDocument();
    expect(within(search).getByRole("button", { name: "Filters" })).toBeInTheDocument();
    // The List / Cards switch waits in the Filters popover with venue and dates.
    expect(within(search).queryByRole("group", { name: "Show nights as" })).not.toBeInTheDocument();
    await userEvent.click(within(search).getByRole("button", { name: "Filters" }));
    expect(screen.getByRole("group", { name: "Show nights as" })).toBeInTheDocument();
  });

  it("lists nights coming up soonest first, so this week's comes before next month's", () => {
    const later = { ...nights[0], id: "d2", title: "In March", night_date: "2027-03-05" };
    render(<QuizNightBrowser nights={[later, nights[0]]} liveGameTitle={null} />);
    expect(titles()).toEqual(["Next Friday", "In March"]);
  });

  it("has no Status filter: the tabs do that", async () => {
    render(<QuizNightBrowser nights={nights} liveGameTitle={null} />);
    await userEvent.click(screen.getByRole("button", { name: /^Filters/ }));
    expect(await screen.findByRole("combobox", { name: "Venue" })).toBeInTheDocument();
    expect(screen.queryByRole("combobox", { name: "Status" })).not.toBeInTheDocument();
  });

  it("sends search and date filters to the address for the database to apply, after a pause", async () => {
    render(<QuizNightBrowser nights={nights} liveGameTitle={null} />);
    await openPast();
    await userEvent.type(screen.getByRole("searchbox", { name: "Search by title or venue" }), "pub");
    expect(replace).not.toHaveBeenCalled();
    await waitFor(() => expect(replace).toHaveBeenCalledWith("/nights?q=pub"));
  });

  it("shows the server's page of Past with its total and links to the next page, keeping the filters", async () => {
    const items = nights.filter((night) => night.status === "played" && !night.imported);
    render(<QuizNightBrowser nights={nights} past={{ items, total: 25, page: 2, pageCount: 3 }} initialFilters={{ query: "fri", dates: {} }} startOnPast liveGameTitle={null} />);
    expect(screen.getByRole("tab", { name: "Past (25)" })).toHaveAttribute("aria-selected", "true");
    expect(screen.getByText("11–20 of 25")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Next/ })).toHaveAttribute("href", "/nights?q=fri&page=3");
    expect(screen.getByRole("link", { name: /Previous/ })).toHaveAttribute("href", "/nights?q=fri");
  });

  it("says nothing matched, with a way to clear the filters", async () => {
    render(<QuizNightBrowser nights={nights} liveGameTitle={null} />);
    await userEvent.type(screen.getByRole("searchbox", { name: "Search by title or venue" }), "zzz");
    expect(screen.getByText(/No nights match\. Try other words or fewer filters\./)).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Clear filters" }));
    expect(titles()).toEqual(["Next Friday"]);
  });

  it("says when nothing is coming up", () => {
    render(<QuizNightBrowser nights={nights.slice(1)} liveGameTitle={null} />);
    expect(screen.getByText(/Nothing coming up/)).toBeInTheDocument();
  });

  it("puts question count and % right in quiet text, not chips", async () => {
    render(<QuizNightBrowser nights={nights} liveGameTitle={null} />);
    await openPast();
    const row = screen.getByRole("link", { name: /Last Friday/ }).closest("li") as HTMLElement;
    expect(row).toHaveTextContent("40 questions, 55% right");
  });
});

describe("QuizNightBrowser drafts and venues", () => {
  it("says whether a night coming up is ready, and shows 0 questions for an empty one", () => {
    const empty = { id: "e1", title: "Empty night", venue: "Ballpoint", night_date: "2026-12-10", status: "draft" as const, readiness: { ...readiness, questionCount: 0, label: "No rounds yet", labelTone: "neutral" as const } };
    render(<QuizNightBrowser nights={[empty, ...nights]} liveGameTitle={null} />);
    const row = screen.getByRole("link", { name: /Empty night/ }).closest("li") as HTMLElement;
    expect(row).toHaveTextContent("No rounds yet");
    expect(row).toHaveTextContent("0 questions");
    expect(screen.getByRole("link", { name: /Next Friday/ }).closest("li")).toHaveTextContent("Ready to go live");
  });

  it("filters by venue, including nights with none", async () => {
    render(<QuizNightBrowser nights={[{ ...nights[1], id: "b1", title: "At Ballpoint", venue: "Ballpoint" }, ...nights]} venues={[{ id: "v1", name: "Ballpoint" }]} liveGameTitle={null} />);
    await userEvent.click(screen.getByRole("button", { name: /^Filters/ }));
    await userEvent.click(await screen.findByRole("combobox", { name: "Venue" }));
    await userEvent.click(await screen.findByRole("option", { name: "Ballpoint" }));
    expect(screen.getByRole("status")).toHaveTextContent("0 nights match");
  });
});

describe("QuizNightBrowser with a night live", () => {
  const live = { id: "l1", title: "Tonight", venue: "", night_date: "2026-11-25", status: "live" as const, readiness };

  it("keeps the live night at the top of Coming up with Resume instead of Go live", () => {
    render(<QuizNightBrowser nights={[nights[0], live]} liveGameTitle="Tonight" />);
    expect(titles()).toEqual(["Tonight", "Next Friday"]);
    expect(screen.getByRole("link", { name: "Resume" })).toHaveAttribute("href", "/live/game");
    expect(screen.getByRole("link", { name: /Tonight/ })).toHaveAttribute("href", "/nights/l1");
    const goLive = screen.getByRole("button", { name: "Go live" });
    expect(goLive).toBeDisabled();
    expect(goLive).toHaveAccessibleDescription(/Tonight is live right now\. Only one night can run at a time: resume or end it first\./);
    expect(screen.getAllByText(/is live right now/)).toHaveLength(1);
  });
});

describe("QuizNightBrowser selection and export", () => {
  const box = (title: string) => screen.queryByRole("checkbox", { name: `Select ${title}` });

  it("gives every night but the live one a tick box in the list and on cards", async () => {
    render(<QuizNightBrowser nights={[{ id: "l1", title: "Tonight", venue: "", night_date: "2026-11-25", status: "live" as const, readiness }, ...nights]} liveGameTitle="Tonight" />);
    expect(box("Next Friday")).toBeInTheDocument();
    expect(box("Tonight")).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Actions for Tonight" })).not.toBeInTheDocument();
    await openPast();
    expect(box("Last Friday")).toBeInTheDocument();
    expect(screen.queryByText("Only past nights have results to export.")).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "About exporting results" }));
    expect(await screen.findByText("Only past nights have results to export.")).toBeInTheDocument();
    await userEvent.keyboard("{Escape}");
    await userEvent.click(screen.getByRole("button", { name: /^Filters/ }));
    await userEvent.click(screen.getByRole("button", { name: "Cards" }));
    await userEvent.keyboard("{Escape}");
    expect(box("Two weeks ago")).toBeInTheDocument();
  });

  it("shows the actions in the list's header once a night is ticked, selects all in the tab, and clears", async () => {
    render(<QuizNightBrowser nights={nights} liveGameTitle={null} />);
    await openPast();
    expect(screen.queryByRole("button", { name: "Export" })).not.toBeInTheDocument();
    await userEvent.click(box("Last Friday")!);
    expect(screen.getByText("1 selected")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Export" })).toBeEnabled();
    await userEvent.click(screen.getByRole("checkbox", { name: "Select all nights" }));
    expect(screen.getByText("3 selected")).toBeInTheDocument();
    expect(box("Old pub quiz")).toBeChecked();
    await userEvent.click(screen.getByRole("button", { name: "Clear" }));
    expect(box("Last Friday")).not.toBeChecked();
  });

  it("selects every night on the page", async () => {
    const many = Array.from({ length: 10 }, (_, index) => ({ ...nights[1], id: `n${index}`, title: `Night ${index}`, night_date: `2026-10-${String(index + 1).padStart(2, "0")}` }));
    render(<QuizNightBrowser nights={many} liveGameTitle={null} />);
    await openPast();
    await userEvent.click(screen.getByRole("checkbox", { name: "Select all nights" }));
    expect(screen.getByText("10 selected")).toBeInTheDocument();
  });

  it("exports the ticked nights as Excel or CSV", async () => {
    render(<QuizNightBrowser nights={nights} liveGameTitle={null} />);
    await openPast();
    await userEvent.click(box("Last Friday")!);
    await userEvent.click(box("Old pub quiz")!);
    await userEvent.click(screen.getByRole("button", { name: "Export" }));
    await userEvent.click(await screen.findByRole("menuitem", { name: "CSV" }));
    expect(exportNightResults).toHaveBeenCalledWith(["p1", "i1"]);
    expect(saveResults).toHaveBeenCalledWith(expect.arrayContaining([expect.objectContaining({ id: "p1" })]), "csv");
    await userEvent.click(screen.getByRole("button", { name: "Export" }));
    await userEvent.click(await screen.findByRole("menuitem", { name: "Excel" }));
    expect(saveResults).toHaveBeenLastCalledWith(expect.any(Array), "xlsx");
  });

  it("has nothing to export for nights coming up alone", async () => {
    render(<QuizNightBrowser nights={nights} liveGameTitle={null} />);
    await userEvent.click(box("Next Friday")!);
    expect(screen.getByRole("button", { name: "Export" })).toBeDisabled();
  });

  it("deletes only the ticked drafts, across tabs, saying played nights stay", async () => {
    render(<QuizNightBrowser nights={nights} liveGameTitle={null} />);
    await userEvent.click(box("Next Friday")!);
    await openPast();
    await userEvent.click(box("Last Friday")!);
    await userEvent.click(screen.getByRole("button", { name: "Delete" }));
    const confirm = await screen.findByRole("alertdialog", { name: "Delete 1 draft night?" });
    expect(confirm).toHaveTextContent("played nights stay as they are");
    await userEvent.click(within(confirm).getByRole("button", { name: "Delete 1 draft" }));
    expect(deleteNights).toHaveBeenLastCalledWith(["d1"]);
  });

  it("offers no Delete when only played nights are ticked", async () => {
    render(<QuizNightBrowser nights={nights} liveGameTitle={null} />);
    await openPast();
    await userEvent.click(box("Last Friday")!);
    expect(screen.queryByRole("button", { name: "Delete" })).not.toBeInTheDocument();
  });

  it("deletes a draft night from its ⋮ menu", async () => {
    render(<QuizNightBrowser nights={nights} liveGameTitle={null} />);
    await userEvent.click(screen.getByRole("button", { name: "Actions for Next Friday" }));
    await userEvent.click(await screen.findByRole("menuitem", { name: "Delete" }));
    const confirm = await screen.findByRole("alertdialog", { name: "Delete “Next Friday”?" });
    expect(confirm).toHaveTextContent("Approved questions stay in your library");
    await userEvent.click(within(confirm).getByRole("button", { name: "Delete night" }));
    expect(deleteNights).toHaveBeenLastCalledWith(["d1"]);
  });

  it("keeps played and imported nights: their ⋮ menu has no Delete", async () => {
    render(<QuizNightBrowser nights={nights} liveGameTitle={null} />);
    await openPast();
    await userEvent.click(screen.getByRole("button", { name: "Actions for Last Friday" }));
    expect(await screen.findByRole("menuitem", { name: "Duplicate" })).toBeInTheDocument();
    expect(screen.queryByRole("menuitem", { name: "Delete" })).not.toBeInTheDocument();
  });

  it("duplicates a night from its ⋮ menu, starting from the same venue", async () => {
    render(<QuizNightBrowser nights={[{ ...nights[1], venue: "Kilimani" }]} liveGameTitle={null} venues={[{ id: "v1", name: "Kilimani" } as never]} />);
    await openPast();
    await userEvent.click(screen.getByRole("button", { name: "Actions for Last Friday" }));
    await userEvent.click(await screen.findByRole("menuitem", { name: "Duplicate" }));
    const dialog = await screen.findByRole("dialog", { name: "Duplicate “Last Friday”" });
    expect(within(dialog).getByRole("combobox", { name: /Venue/ })).toHaveValue("Kilimani");
    // A copy never shares the original's name.
    expect(within(dialog).getByLabelText(/Title/)).toHaveValue("Copy of Last Friday");
    expect(within(dialog).getByRole("button", { name: "Duplicate night" })).toBeInTheDocument();
  });

  it("shows why an export failed", async () => {
    exportNightResults.mockResolvedValueOnce({ error: "The results couldn’t be loaded. Try again." } as never);
    render(<QuizNightBrowser nights={nights} liveGameTitle={null} />);
    await openPast();
    await userEvent.click(box("Last Friday")!);
    await userEvent.click(screen.getByRole("button", { name: "Export" }));
    await userEvent.click(await screen.findByRole("menuitem", { name: "CSV" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("The results couldn’t be loaded");
  });
});
