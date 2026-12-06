import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

vi.mock("@/features/play/JoinForm", () => ({ JoinForm: () => <form aria-label="Join" /> }));

const JoinPage = (await import("./page")).default;

describe("Join page", () => {
  it("shows the join form with the floating WhatsApp support button", () => {
    render(<JoinPage />);
    expect(screen.getByRole("form", { name: "Join" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Chat with support on WhatsApp" })).toBeInTheDocument();
  });
});
