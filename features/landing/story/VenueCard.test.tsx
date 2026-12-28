import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { VenueCard } from "./VenueCard";

describe("VenueCard", () => {
  it("marks only Jupiter, the planet with the shortest day, as the right answer", () => {
    const { container } = render(<VenueCard />);
    const right = [...container.querySelectorAll("[data-venue-answer]")];
    expect(right.map((answer) => answer.textContent)).toEqual(["Jupiter"]);
  });
});
