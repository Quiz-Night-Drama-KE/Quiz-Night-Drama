import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { contentSecurityPolicy } from "@/lib/http/securityHeaders";
import { clipEmbedUrl } from "@/lib/questions/music";
import { MusicClipPlayer } from "./MusicClipPlayer";
import { QuestionScreen } from "./QuestionScreen";
import type { VenueView } from "../venueView/venue";

const clip = { videoId: "dQw4w9WgXcQ", start: 83, duration: 8 };

describe("MusicClipPlayer (host's device)", () => {
  it("plays only the clip, from its start to its end, in YouTube's privacy-enhanced player", () => {
    expect(clipEmbedUrl(clip, true)).toBe("https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ?start=83&end=91&rel=0&playsinline=1&autoplay=1");
    expect(clipEmbedUrl(clip, false)).toContain("autoplay=0");
  });

  it("starts without playing, then Play and Replay restart the clip with sound", async () => {
    render(<MusicClipPlayer {...clip} />);
    expect(screen.getByText(/Plays 8 seconds from 1:23 on/)).toBeInTheDocument();
    expect(screen.getByTitle("Music clip")).toHaveAttribute("src", expect.stringContaining("autoplay=0"));

    await userEvent.click(screen.getByRole("button", { name: "Play clip" }));
    const playing = screen.getByTitle("Music clip");
    expect(playing).toHaveAttribute("src", expect.stringContaining("autoplay=1"));

    await userEvent.click(screen.getByRole("button", { name: "Replay clip" }));
    // A fresh player, so the clip starts again from its start.
    expect(screen.getByTitle("Music clip")).not.toBe(playing);
  });

  it("is allowed by the security policy, and only from the privacy-enhanced domain", () => {
    expect(contentSecurityPolicy("n")).toMatch(/frame-src [^;]*https:\/\/www\.youtube-nocookie\.com/);
    expect(contentSecurityPolicy("n")).not.toMatch(/frame-src [^;]*https:\/\/www\.youtube\.com/);
  });
});

describe("QuestionScreen (venue TV) for music", () => {
  const view = { round: { number: 0, topic: "Kenyan Music" } } as VenueView;
  const question = { number: 1, type: "music", text: "Name the song and the artist", body: null, options: null, items: null, unit: null, imageUrl: null, hasCheckin: false, musicAsk: "both" as const, acceptsRange: false, answer: null, answerOrder: null, isBonus: false, optionCounts: null };

  it("shows a listening screen and how to answer, never a video", () => {
    const { container } = render(<QuestionScreen view={view} question={question} />);
    expect(screen.getByText("Listen… then type the song and the artist on your phone (1 point each)")).toBeInTheDocument();
    expect(container.querySelector("iframe")).toBeNull();
  });
});
