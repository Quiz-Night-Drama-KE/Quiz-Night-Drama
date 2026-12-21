import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

vi.mock("@/features/play/join/JoinForm", () => ({ JoinForm: () => <form aria-label="Join" /> }));

const JoinPage = (await import("./page")).default;

describe("Join page", () => {
  it("shows the join form with no floating WhatsApp button over it", () => {
    render(<JoinPage />);
    expect(screen.getByRole("form", { name: "Join" })).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: "Chat with support on WhatsApp" })).not.toBeInTheDocument();
  });
});
