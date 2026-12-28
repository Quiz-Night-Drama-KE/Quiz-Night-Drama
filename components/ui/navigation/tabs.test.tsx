import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "./tabs";

function RoundTabs() {
  return (
    <Tabs defaultValue="now">
      <TabsList>
        <TabsTrigger value="now">This round</TabsTrigger>
        <TabsTrigger value="past">Past rounds</TabsTrigger>
      </TabsList>
      <TabsContent value="now">Question 3</TabsContent>
      <TabsContent value="past">Round 1: 7 of 10</TabsContent>
    </Tabs>
  );
}

describe("Tabs", () => {
  it("shows the selected tab's panel", async () => {
    render(<RoundTabs />);
    expect(screen.getByRole("tab", { name: "This round" })).toHaveAttribute("aria-selected", "true");
    expect(screen.getByText("Question 3")).toBeVisible();

    await userEvent.click(screen.getByRole("tab", { name: "Past rounds" }));

    expect(screen.getByRole("tab", { name: "Past rounds" })).toHaveAttribute("aria-selected", "true");
    expect(screen.getByText("Round 1: 7 of 10")).toBeVisible();
  });

  it("moves between tabs with the arrow keys", async () => {
    render(<RoundTabs />);
    screen.getByRole("tab", { name: "This round" }).focus();

    await userEvent.keyboard("{ArrowRight}");

    expect(screen.getByRole("tab", { name: "Past rounds" })).toHaveFocus();
  });

  it("keeps every tab on one line and scrolls sideways when they don't fit", () => {
    render(<RoundTabs />);
    expect(screen.getByRole("tablist")).toHaveClass("overflow-x-auto", "group-data-horizontal/tabs:contain-inline-size");
    expect(screen.getByRole("tablist")).not.toHaveClass("flex-wrap");
    expect(screen.getByRole("tab", { name: "Past rounds" })).toHaveClass("shrink-0", "whitespace-nowrap");
  });

  it("scrolls a half-hidden tab into view when it is chosen", async () => {
    render(<RoundTabs />);
    const list = screen.getByRole("tablist");
    const past = screen.getByRole("tab", { name: "Past rounds" });
    list.getBoundingClientRect = () => new DOMRect(0, 0, 200, 40);
    past.getBoundingClientRect = () => new DOMRect(150, 0, 100, 40);
    await userEvent.click(past);
    expect(list.scrollLeft).toBeGreaterThanOrEqual(50);
  });
});
