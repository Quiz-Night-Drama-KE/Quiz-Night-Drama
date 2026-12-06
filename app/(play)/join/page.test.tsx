import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

vi.mock("@/features/play/JoinForm", () => ({ JoinForm: () => <form aria-label="Join" /> }));

const JoinPage = (await import("./page")).default;

describe("Join page", () => {
  it("shows the join form without the floating WhatsApp support button", () => {
    render(<JoinPage />);
    expect(screen.getByRole("form", { name: "Join" })).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: /WhatsApp/ })).not.toBeInTheDocument();
  });
});
