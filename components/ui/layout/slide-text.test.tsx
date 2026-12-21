import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { SlideText } from "./slide-text";

describe("SlideText", () => {
  it("renders bold, italic and bullets as real elements", () => {
    render(<SlideText text={"**Happy hour** till *9pm*\n- Cocktails\n- Snacks"} />);
    expect(screen.getByText("Happy hour").tagName).toBe("STRONG");
    expect(screen.getByText("9pm").tagName).toBe("EM");
    expect(screen.getAllByRole("listitem").map((item) => item.textContent)).toEqual(["Cocktails", "Snacks"]);
  });

  it("shows HTML as plain text", () => {
    const { container } = render(<SlideText text="<b>hi</b>" />);
    expect(container.querySelector("b")).toBeNull();
    expect(screen.getByText("<b>hi</b>")).toBeInTheDocument();
  });
});
