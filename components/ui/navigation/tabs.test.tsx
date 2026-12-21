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
});
