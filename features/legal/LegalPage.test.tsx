import { render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { LegalPage } from "./LegalPage";

describe("LegalPage", () => {
  it("lists the document's sections and links between the two legal pages", async () => {
    render(
      <LegalPage title="Privacy Policy" updated="19 October 2026">
        <p>Intro</p>
        <h2>Who this covers</h2>
        <h2 id="retention">How long we keep it</h2>
      </LegalPage>,
    );
    expect(screen.getByRole("heading", { level: 1, name: "Privacy Policy" })).toBeInTheDocument();
    expect(screen.getByText("Last updated 19 October 2026")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Privacy Policy", current: "page" })).toHaveAttribute("href", "/privacy");

    await waitFor(() => expect(screen.getAllByRole("link", { name: /Who this covers/ })[0]).toHaveAttribute("href", "#who-this-covers"));
    expect(screen.getAllByRole("link", { name: /How long we keep it/ })[0]).toHaveAttribute("href", "#retention");
    // The first section is selected on arrival.
    expect(screen.getAllByRole("link", { name: /Who this covers/ })[0]).toHaveAttribute("aria-current", "location");
    expect(screen.getAllByRole("link", { name: /How long we keep it/ })[0]).not.toHaveAttribute("aria-current");
  });
});
