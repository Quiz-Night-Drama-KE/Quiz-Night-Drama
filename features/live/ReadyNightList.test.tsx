import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { nightReadiness } from "@/lib/nights/readiness";
import type { ReadyNight } from "./queries";
import { ReadyNightList } from "./ReadyNightList";

const approveQuestions = vi.fn();
const refresh = vi.fn();
vi.mock("@/features/night-plan/questionActions", () => ({ approveQuestions: (...args: unknown[]) => approveQuestions(...args) }));
vi.mock("./actions", () => ({ startGame: vi.fn() }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh, push: vi.fn() }) }));

const night = (overrides: Partial<ReadyNight>): ReadyNight => ({
  id: "n1",
  title: "Friday trivia",
  venue: "Kilimani Taproom",
  nightDate: "2026-11-27",
  questionCount: 10,
  roundCount: 2,
  readiness: nightReadiness([{ plannedCount: 5, questionCount: 5 }, { plannedCount: 5, questionCount: 5 }], 0),
  venueDefaults: { maxTeams: null, playersPerTeam: null },
  toReview: [],
  shortRounds: [],
  ...overrides,
});

const card = (title: string) => screen.getByRole("heading", { name: title }).closest("li") as HTMLElement;

describe("ReadyNightList", () => {
  beforeEach(() => {
    approveQuestions.mockReset().mockResolvedValue({});
    refresh.mockReset();
  });

  it("lets a ready night start", () => {
    render(<ReadyNightList nights={[night({})]} />);
    expect(within(card("Friday trivia")).getByText("Ready")).toBeInTheDocument();
    expect(within(card("Friday trivia")).getByRole("button", { name: "Start this night" })).toBeInTheDocument();
  });

  it("lists questions to review by round, with Review now and Approve all", async () => {
    render(
      <ReadyNightList
        nights={[night({ id: "n2", title: "Pub quiz", readiness: nightReadiness([{ plannedCount: 5, questionCount: 5 }], 2), toReview: [{ roundId: "r1", topic: "Music", questionIds: ["q1", "q2"] }] })]}
      />,
    );
    const pubQuiz = card("Pub quiz");
    expect(within(pubQuiz).queryByRole("button", { name: "Start this night" })).not.toBeInTheDocument();
    expect(within(pubQuiz).getByText("2 questions to review in Music")).toBeInTheDocument();
    expect(within(pubQuiz).getByRole("link", { name: "Review now" })).toHaveAttribute("href", "/plan/n2#review-heading");
    await userEvent.click(within(pubQuiz).getByRole("button", { name: "Approve all in Music" }));
    await waitFor(() => expect(approveQuestions).toHaveBeenCalledWith("n2", ["q1", "q2"]));
    await waitFor(() => expect(refresh).toHaveBeenCalled());
  });

  it("says which rounds are short and links to fill them", () => {
    render(
      <ReadyNightList
        nights={[night({ id: "n3", title: "Quiz", readiness: nightReadiness([{ plannedCount: 5, questionCount: 2 }], 0), shortRounds: [{ roundId: "r1", topic: "Sport", missing: 3 }] })]}
      />,
    );
    expect(screen.getByText("Sport needs 3 more questions")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Fill it: Sport" })).toHaveAttribute("href", "/plan/n3");
  });
});
