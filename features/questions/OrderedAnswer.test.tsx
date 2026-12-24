import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { AnswerText, OrderedAnswer, orderedItems } from "./OrderedAnswer";

describe("orderedItems", () => {
  it("splits an arrow-joined answer", () => {
    expect(orderedItems("Kenyatta → Moi → Kibaki")).toEqual(["Kenyatta", "Moi", "Kibaki"]);
  });
  it("leaves other answers alone", () => {
    expect(orderedItems("Nairobi")).toBeNull();
    expect(orderedItems("")).toBeNull();
    expect(orderedItems(null)).toBeNull();
    expect(orderedItems("A → ")).toBeNull();
  });
});

describe("OrderedAnswer", () => {
  it("lists the items in order with their positions", () => {
    render(<OrderedAnswer items={["Moi", "Kibaki"]} />);
    const items = screen.getAllByRole("listitem");
    expect(items.map((item) => item.textContent)).toEqual(["1Moi", "2Kibaki"]);
  });
});

describe("AnswerText", () => {
  it("draws an ordering as a list and plain text as text", () => {
    const { rerender } = render(<AnswerText text="A → B" />);
    expect(screen.getAllByRole("listitem")).toHaveLength(2);
    rerender(<AnswerText text="Nairobi" />);
    expect(screen.queryByRole("list")).toBeNull();
    expect(screen.getByText("Nairobi")).toBeTruthy();
  });
});
