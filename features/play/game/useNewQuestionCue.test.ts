import { renderHook } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { useNewQuestionCue } from "./useNewQuestionCue";

describe("useNewQuestionCue", () => {
  it("cues new questions but not the ones already showing on first load", () => {
    const vibrate = vi.fn();
    Object.defineProperty(navigator, "vibrate", { value: vibrate, configurable: true });
    const { result, rerender } = renderHook(({ ids }) => useNewQuestionCue(ids), { initialProps: { ids: ["q1"] } });
    expect(result.current.newestId).toBeNull();
    expect(vibrate).not.toHaveBeenCalled();

    rerender({ ids: ["q1", "q2"] });
    expect(result.current.newestId).toBe("q2");
    expect(vibrate).toHaveBeenCalledWith(200);

    rerender({ ids: ["q1", "q2"] });
    expect(vibrate).toHaveBeenCalledTimes(1);
  });

});

describe("useNewQuestionCue while loading", () => {
  it("doesn't cue the questions that arrive with the first load", () => {
    const vibrate = vi.fn();
    Object.defineProperty(navigator, "vibrate", { value: vibrate, configurable: true });
    const { result, rerender } = renderHook(({ ids }: { ids: string[] | null }) => useNewQuestionCue(ids), { initialProps: { ids: null as string[] | null } });
    rerender({ ids: ["q1", "q2"] });
    expect(result.current.newestId).toBeNull();
    expect(vibrate).not.toHaveBeenCalled();
  });
});
