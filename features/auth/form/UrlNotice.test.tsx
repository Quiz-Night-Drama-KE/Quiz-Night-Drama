import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { UrlNotice } from "./UrlNotice";

let search = "";
vi.mock("next/navigation", () => ({ useSearchParams: () => new URLSearchParams(search) }));

describe("UrlNotice", () => {
  it("explains an expired link", () => {
    search = "error=callback";
    render(<UrlNotice />);
    expect(screen.getByRole("alert")).toHaveTextContent("That link has expired or was already used.");
  });

  it("shows nothing without a known error", () => {
    search = "error=unknown";
    render(<UrlNotice />);
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });
});
