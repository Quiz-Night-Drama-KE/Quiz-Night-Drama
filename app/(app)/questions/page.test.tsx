import { render, screen } from "@testing-library/react";
import { Suspense, type ReactElement } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { LibraryItem, LibraryPage } from "@/features/question-bank/types";

vi.mock("server-only", () => ({}));
vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh: vi.fn(), replace: vi.fn() }), usePathname: () => "/questions" }));
vi.mock("@/features/question-bank/queries", () => ({ LIBRARY_PAGE_SIZE: 20, listLibraryQuestions: vi.fn() }));
vi.mock("@/features/question-bank/overviewActions", () => ({ getBankOverview: vi.fn() }));
vi.mock("@/features/question-bank/libraryActions", () => ({ updateLibraryQuestion: vi.fn(), keepLibraryQuestion: vi.fn(), deleteLibraryQuestion: vi.fn() }));
vi.mock("@/features/night-plan/questionActions", () => ({ applyTimelessRewrite: vi.fn() }));
vi.mock("@/features/import/ImportDialog", () => ({ ImportDialog: () => <button type="button">Import past quizzes</button> }));

const { listLibraryQuestions } = await import("@/features/question-bank/queries");
const { getBankOverview } = await import("@/features/question-bank/overviewActions");
const QuestionsPage = (await import("./page")).default;

const overview = { topics: [{ name: "Geography", count: 3 }], untagged: 0, unchecked: 0, venues: [], hasNoVenue: false, years: [] };
const item = (id: string): LibraryItem => ({
  id,
  nightId: "n1",
  text: `Question ${id}`,
  type: "typeanswer",
  answer: "Nairobi",
  topic: "Geography",
  fromTitle: "Quiz",
  fromDate: "2025-05-01",
  fromVenue: null,
  difficulty: null,
  lastUsedOn: "2025-05-01",
  lastUsedVenue: null,
  outOfDate: null,
  question: { type: "typeanswer", text: `Question ${id}`, answer: "Nairobi", alts: [] },
  timesPlayed: 0,
  percentCorrect: null,
  rewrite: null,
  archivedAt: null,
  typeChangedAt: null,
  canDelete: false,
});
const page = (over: Partial<LibraryPage>): LibraryPage => ({ items: [], total: 0, page: 1, pageCount: 1, ...over });

/** Renders the page, running its async server component inside Suspense. */
async function renderPage(params: Record<string, string> = {}) {
  // The whole page, header included, is one Suspense part whose async server component is awaited by hand.
  const suspense = QuestionsPage({ searchParams: Promise.resolve(params) }) as ReactElement<{ children: ReactElement<Record<string, unknown>> & { type: (props: unknown) => Promise<ReactElement> } }>;
  expect(suspense.type).toBe(Suspense);
  const inner = suspense.props.children;
  render(await inner.type(inner.props));
}

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(getBankOverview).mockResolvedValue(overview);
});

describe("Questions page", () => {
  it("lists the questions under a heading, with filters and a pager", async () => {
    vi.mocked(listLibraryQuestions).mockResolvedValue(page({ items: [item("a"), item("b")], total: 45, pageCount: 3 }));
    await renderPage();
    expect(screen.getByRole("heading", { level: 1, name: "Questions" })).toBeInTheDocument();
    expect(screen.getAllByRole("listitem").some((row) => row.textContent?.includes("Question a"))).toBe(true);
    expect(screen.getByRole("status")).toHaveTextContent("45 questions");
    expect(screen.getByRole("navigation", { name: "Pages of questions" })).toBeInTheDocument();
  });

  it("numbers questions on from the earlier pages and drops the bank tip", async () => {
    vi.mocked(listLibraryQuestions).mockResolvedValue(page({ items: [item("a"), item("b")], total: 45, page: 2, pageCount: 3 }));
    await renderPage({ page: "2" });
    const rows = screen.getAllByRole("listitem").filter((row) => row.textContent?.includes("Question "));
    expect(rows[0]).toHaveTextContent("21.Question a");
    expect(rows[1]).toHaveTextContent("22.Question b");
    expect(screen.queryByText("Your question bank")).not.toBeInTheDocument();
  });

  it("reads the filters and page from the address", async () => {
    vi.mocked(listLibraryQuestions).mockResolvedValue(page({ items: [item("a")], total: 1 }));
    await renderPage({ q: "nairobi", outdated: "1", page: "2" });
    expect(listLibraryQuestions).toHaveBeenCalledWith({ keyword: "nairobi", outOfDate: true }, 2);
  });

  it("shows a calm empty state with a retry, not the error page, when the questions can't load", async () => {
    const consoleError = vi.spyOn(console, "error").mockImplementation(() => {});
    vi.mocked(listLibraryQuestions).mockRejectedValue(new Error("column questions.archived_at does not exist"));
    await renderPage();
    expect(screen.getByRole("heading", { name: "Your questions didn’t load" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Try again" })).toHaveAttribute("href", "/questions");
    expect(consoleError).toHaveBeenCalled();
    consoleError.mockRestore();
  });

  it("keeps a way to the archived questions when every question is archived", async () => {
    vi.mocked(listLibraryQuestions).mockImplementation(async (filters) => (filters.archived ? page({ items: [item("a")], total: 7 }) : page({})));
    await renderPage();
    expect(screen.queryByRole("heading", { name: "No questions yet" })).not.toBeInTheDocument();
    expect(screen.getByRole("search")).toBeInTheDocument();
    expect(screen.getByText(/All your questions are archived \(7\)/)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Show archived questions" })).toHaveAttribute("href", expect.stringContaining("archived"));
  });

  it("explains an empty library and links to importing past quizzes", async () => {
    vi.mocked(listLibraryQuestions).mockResolvedValue(page({}));
    await renderPage();
    expect(screen.getByRole("heading", { name: "No questions yet" })).toBeInTheDocument();
    expect(screen.getAllByRole("button", { name: "Import past quizzes" })).toHaveLength(1);
    expect(screen.queryByRole("search")).not.toBeInTheDocument();
  });

  it("says nothing matched when filters are on, with a way back", async () => {
    vi.mocked(listLibraryQuestions).mockResolvedValue(page({}));
    await renderPage({ q: "zzz" });
    expect(screen.queryByRole("heading", { name: "No questions yet" })).not.toBeInTheDocument();
    expect(screen.getByText(/No questions match/)).toBeInTheDocument();
    expect(screen.getAllByRole("link", { name: "Clear filters" })[0]).toHaveAttribute("href", "/questions");
  });

  it("says AI is sorting and checking older questions in the background, with nothing to click", async () => {
    vi.mocked(getBankOverview).mockResolvedValue({ ...overview, untagged: 7, unchecked: 12 });
    vi.mocked(listLibraryQuestions).mockResolvedValue(page({ items: [item("a")], total: 1 }));
    await renderPage();
    expect(screen.getByText("AI is tidying up your older questions")).toBeInTheDocument();
    expect(screen.getByText(/sorting 7 questions into topics and checking 12 questions for out-of-date answers in the background/)).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Sort with AI|Check for out-of-date/ })).not.toBeInTheDocument();
  });

  it("shows the same retry state when the overview can't load", async () => {
    vi.mocked(listLibraryQuestions).mockResolvedValue(page({}));
    vi.mocked(getBankOverview).mockResolvedValue({ error: "You’ve been signed out." });
    await renderPage();
    expect(screen.getByRole("heading", { name: "Your questions didn’t load" })).toBeInTheDocument();
  });
});
