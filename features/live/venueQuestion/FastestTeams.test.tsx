import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { FastestTeams } from "./FastestTeams";

const teams = ["Owls", "Cheetahs", "Catniss", "Brainiacs"].map((name, index) => ({ name, avatar: index, colour: index }));

describe("FastestTeams", () => {
  it("names the first teams in order, with no time or points", () => {
    render(<FastestTeams teams={teams} />);
    const items = within(screen.getByRole("region", { name: "Fastest to answer" })).getAllByRole("listitem");
    expect(items.map((item) => item.textContent)).toEqual(["11. Owls", "22. Cheetahs", "33. Catniss", "44. Brainiacs"]);
    expect(screen.queryByText(/pts|\ds/)).not.toBeInTheDocument();
  });

  it("shows nothing before anyone has answered", () => {
    const { container } = render(<FastestTeams teams={[]} />);
    expect(container).toBeEmptyDOMElement();
  });
});
