import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { ClipCheck } from "./ClipCheck";

const clip = { videoId: "dQw4w9WgXcQ", start: 83, duration: 8 };

describe("ClipCheck", () => {
  it("warns when the owner only lets the video play on YouTube, and points to lyric and audio videos", () => {
    render(<ClipCheck check="blocked" title="" clip={clip} />);
    expect(screen.getByRole("alert")).toHaveTextContent("This video won’t play on the night");
    expect(screen.getByRole("alert")).toHaveTextContent(/Lyric videos and audio uploads/);
    expect(screen.queryByRole("button", { name: /Preview/ })).not.toBeInTheDocument();
  });

  it("says when a video can't be found", () => {
    render(<ClipCheck check="missing" title="" clip={clip} />);
    expect(screen.getByRole("alert")).toHaveTextContent("This video can’t be found");
  });

  it("previews exactly the snippet teams will hear, only once the host asks", async () => {
    render(<ClipCheck check="playable" title="Unbwogable (Lyrics)" clip={clip} />);
    expect(screen.getByText(/It can play on the night/)).toBeInTheDocument();
    expect(screen.getByText("1:23 to 1:31")).toBeInTheDocument();
    expect(screen.queryByTitle("Snippet preview")).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Preview the snippet" }));
    expect(screen.getByTitle("Snippet preview")).toHaveAttribute("src", expect.stringContaining("start=83&end=91"));
    expect(screen.getByRole("button", { name: "Play the snippet again" })).toBeInTheDocument();
  });

  it("says nothing when YouTube couldn't be reached", () => {
    const { container } = render(<ClipCheck check="unknown" title="" clip={clip} />);
    expect(container).toBeEmptyDOMElement();
  });
});
