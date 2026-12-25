import { describe, expect, it } from "vitest";
import type { Question } from "@/lib/questions/types";
import { withSuggestedAnswer, writerCheck } from "./checkVerdict";

const button: Question = { type: "button", text: "Capital of Burundi?", options: ["Gitega", "Bujumbura", "Kigali", "Kampala"], answer: "Bujumbura" };
const range: Question = { type: "range", text: "Year?", value: 1990, min: 1985, max: 1995 };

describe("AI check verdicts", () => {
  it("flags the writer's doubts only when it had some", () => {
    expect(writerCheck({ confidence: "high", check: "" })).toBeNull();
    expect(writerCheck({ confidence: "low", check: "" })).toMatchObject({ verdict: "unsure", by: "writer", note: "AI wasn’t fully confident about this one." });
  });

  it("applies a suggestion, keeping a range's width", () => {
    expect(withSuggestedAnswer(button, "Gitega")).toMatchObject({ answer: "Gitega" });
    expect(withSuggestedAnswer(button, "Nairobi")).toBeNull();
    expect(withSuggestedAnswer(range, "2000")).toMatchObject({ value: 2000, min: 1995, max: 2005 });
    expect(withSuggestedAnswer({ type: "reorder", text: "Order", items: ["a", "b"] }, "x")).toBeNull();
  });
});
