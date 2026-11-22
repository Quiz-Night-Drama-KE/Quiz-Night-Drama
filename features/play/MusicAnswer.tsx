import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { AnswerProps } from "./answerTypes";

const savedParts = (answer: AnswerProps["question"]["myAnswer"]): [string, string] =>
  Array.isArray(answer) ? [answer[0] ?? "", answer[1] ?? ""] : ["", ""];

/**
 * Music: the song, the artist, or both (1 point each), typed while the clip plays at the venue.
 * Saved together as [song, artist]; a part the question doesn't ask for stays "".
 */
export function MusicAnswer({ question, onSave }: Readonly<AnswerProps>) {
  const asksSong = question.musicAsk !== "artist";
  const asksArtist = question.musicAsk !== "song";
  const saved = savedParts(question.myAnswer);
  const [song, setSong] = useState(saved[0]);
  const [artist, setArtist] = useState(saved[1]);
  const [lastSaved, setLastSaved] = useState(saved.join("\u0000"));
  // A teammate or a retry changed the saved answer: show it, unless this phone has unsaved typing.
  const savedKey = saved.join("\u0000");
  if (savedKey !== lastSaved) {
    const previous = lastSaved.split("\u0000");
    setLastSaved(savedKey);
    if (song === previous[0]) setSong(saved[0]);
    if (artist === previous[1]) setArtist(saved[1]);
  }
  const typed: [string, string] = [asksSong ? song.trim() : "", asksArtist ? artist.trim() : ""];
  const isSaved = (typed[0] || typed[1]) !== "" && typed[0] === saved[0] && typed[1] === saved[1];
  return (
    <form
      className="grid gap-2"
      onSubmit={(event) => {
        event.preventDefault();
        if (typed[0] || typed[1]) onSave(typed);
      }}
    >
      {asksSong && (
        <Input aria-label={`Song for question ${question.number}`} placeholder="The song" value={song} maxLength={100} enterKeyHint={asksArtist ? "next" : "done"} onChange={(event) => setSong(event.target.value)} />
      )}
      {asksArtist && (
        <Input aria-label={`Artist for question ${question.number}`} placeholder="The artist" value={artist} maxLength={100} enterKeyHint="done" onChange={(event) => setArtist(event.target.value)} />
      )}
      {question.musicAsk === "both" && <p className="text-sm text-ink-600">1 point each. Answer one if you only know one.</p>}
      <Button type="submit" variant={isSaved ? "outline" : "default"}>
        {isSaved ? "Saved" : "Save"}
      </Button>
    </form>
  );
}
