import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { AVATAR_COUNT, TEAM_COLOURS, TeamAvatar } from "./TeamAvatar";

describe("TeamAvatar", () => {
  it("has 15 distinct characters and 8 colours", () => {
    expect(AVATAR_COUNT).toBe(15);
    expect(TEAM_COLOURS).toHaveLength(8);
    const names = Array.from({ length: AVATAR_COUNT }, (_, avatar) => {
      const { container, unmount } = render(<TeamAvatar avatar={avatar} />);
      const name = container.querySelector("svg")?.dataset.avatar;
      unmount();
      return name;
    });
    expect(new Set(names).size).toBe(15);
  });

  it("is decorative and paints the team colour behind the character", () => {
    const { container } = render(<TeamAvatar avatar={3} colour={1} />);
    const svg = container.querySelector("svg") as SVGElement;
    expect(svg).toHaveAttribute("aria-hidden");
    expect(svg.style.background).toBe("var(--mint-400)");
  });
});
