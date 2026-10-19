import { describe, expect, it } from "vitest";
import { applyFormat, parseInline, parseSlideText } from "./slideText";

describe("slide text", () => {
  it("reads bold and italic", () => {
    expect(parseInline("**Happy hour** till *9pm*!")).toEqual([
      { text: "Happy hour", bold: true },
      { text: " till " },
      { text: "9pm", italic: true },
      { text: "!" },
    ]);
  });

  it("groups bullet lines into one list and keeps paragraphs", () => {
    expect(parseSlideText("Tonight:\n- **2-for-1** cocktails\n- Free *popcorn*\n\nSee you next week")).toEqual([
      { kind: "paragraph", parts: [{ text: "Tonight:" }] },
      { kind: "list", items: [[{ text: "2-for-1", bold: true }, { text: " cocktails" }], [{ text: "Free " }, { text: "popcorn", italic: true }]] },
      { kind: "paragraph", parts: [{ text: "See you next week" }] },
    ]);
  });

  it("never treats text as HTML", () => {
    expect(parseSlideText("<img src=x onerror=alert(1)>")).toEqual([{ kind: "paragraph", parts: [{ text: "<img src=x onerror=alert(1)>" }] }]);
  });

  it("wraps a selection in bold or italic markers", () => {
    expect(applyFormat("Happy hour till 9", 0, 10, "bold")).toEqual({ text: "**Happy hour** till 9", start: 2, end: 12 });
    expect(applyFormat("till 9", 0, 0, "italic")).toEqual({ text: "*italic text*till 9", start: 1, end: 12 });
  });

  it("turns the selected lines into bullets", () => {
    expect(applyFormat("Drinks\nSnacks", 0, 13, "list").text).toBe("- Drinks\n- Snacks");
  });
});
