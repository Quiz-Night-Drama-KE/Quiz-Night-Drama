import { describe, expect, it } from "vitest";
import { formSnapshot, valuesDiffer } from "./dirtiness";

describe("valuesDiffer", () => {
  it("ignores key order and treats a reverted value as unchanged", () => {
    expect(valuesDiffer({ a: 1, b: { c: "x", d: [1, 2] } }, { b: { d: [1, 2], c: "x" }, a: 1 })).toBe(false);
    expect(valuesDiffer({ a: 1 }, { a: 2 })).toBe(true);
    expect(valuesDiffer({ list: [1, 2] }, { list: [2, 1] })).toBe(true);
  });
});

describe("formSnapshot", () => {
  const form = (html: string) => {
    const element = document.createElement("form");
    element.innerHTML = html;
    return element;
  };

  it("includes hidden inputs and leaves out ignored and self-changing fields", () => {
    const snapshot = formSnapshot(
      form(`<input name="venue" type="hidden" value="Kwani"><input name="title" value="Night"><input name="cf-turnstile-response" value="t"><input name="$ACTION_ID_1" value=""><input name="skip" value="s">`),
      ["skip"],
    );
    expect(JSON.parse(snapshot)).toEqual([
      ["venue", "Kwani"],
      ["title", "Night"],
    ]);
  });

  it("changes when a value changes and matches again when it changes back", () => {
    const element = form(`<input name="title" value="Night">`);
    const before = formSnapshot(element);
    const input = element.querySelector("input")!;
    input.value = "Day";
    expect(formSnapshot(element)).not.toBe(before);
    input.value = "Night";
    expect(formSnapshot(element)).toBe(before);
  });
});
