import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import type { CurrentQuestion } from "@/lib/live/playerView";
import { AnswerControl } from "./AnswerControl";

const music = (fields: Partial<CurrentQuestion>): CurrentQuestion => ({
  id: "m1",
  type: "music",
  text: "Name the song and the artist",
  body: null,
  options: null,
  items: null,
  unit: null,
  musicAsk: "both",
  number: 3,
  myAnswer: null,
  ...fields,
});

describe("MusicAnswer (phone)", () => {
  it("asks for the song and the artist, and saves both together", async () => {
    const onSave = vi.fn();
    render(<AnswerControl question={music({})} onSave={onSave} />);
    expect(screen.getByText("1 point each. Answer one if you only know one.")).toBeInTheDocument();
    await userEvent.type(screen.getByLabelText("Song for question 3"), " Unbwogable ");
    await userEvent.type(screen.getByLabelText("Artist for question 3"), "Gidi Gidi");
    await userEvent.click(screen.getByRole("button", { name: "Save" }));
    expect(onSave).toHaveBeenCalledWith(["Unbwogable", "Gidi Gidi"]);
  });

  it("can save just one part", async () => {
    const onSave = vi.fn();
    render(<AnswerControl question={music({})} onSave={onSave} />);
    await userEvent.type(screen.getByLabelText("Artist for question 3"), "Sauti Sol");
    await userEvent.click(screen.getByRole("button", { name: "Save" }));
    expect(onSave).toHaveBeenCalledWith(["", "Sauti Sol"]);
  });

  it("shows one box when only the artist is asked, and Saved once it matches what's stored", () => {
    render(<AnswerControl question={music({ musicAsk: "artist", myAnswer: ["", "Sauti Sol"] })} onSave={() => {}} />);
    expect(screen.queryByLabelText("Song for question 3")).not.toBeInTheDocument();
    expect(screen.getByLabelText("Artist for question 3")).toHaveValue("Sauti Sol");
    expect(screen.getByRole("button", { name: "Saved" })).toBeInTheDocument();
  });

  it("doesn't save when nothing is typed", async () => {
    const onSave = vi.fn();
    render(<AnswerControl question={music({ musicAsk: "song" })} onSave={onSave} />);
    await userEvent.click(screen.getByRole("button", { name: "Save" }));
    expect(onSave).not.toHaveBeenCalled();
  });
});
