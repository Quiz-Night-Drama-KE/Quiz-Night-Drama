import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/inputs/input";
import type { AnswerProps } from "./answerTypes";

/**
 * Music: the song, the artist, or both (1 point each), typed while the clip plays at the venue.
 * Locked in (final) together as [song, artist]; a part the question doesn't ask for stays "".
 */
export function MusicAnswer({ question, onSave, disabled = false }: Readonly<AnswerProps>) {
  const asksSong = question.musicAsk !== "artist";
  const asksArtist = question.musicAsk !== "song";
  const [song, setSong] = useState("");
  const [artist, setArtist] = useState("");
  const typed: [string, string] = [asksSong ? song.trim() : "", asksArtist ? artist.trim() : ""];
  return (
    <form
      className="grid gap-2"
      onSubmit={(event) => {
        event.preventDefault();
        if (!disabled && (typed[0] || typed[1])) onSave(typed);
      }}
    >
      {asksSong && (
        <Input
          aria-label={`Song for question ${question.number}`}
          placeholder="The song"
          value={song}
          maxLength={100}
          enterKeyHint={asksArtist ? "next" : "done"}
          disabled={disabled}
          onChange={(event) => setSong(event.target.value)}
        />
      )}
      {asksArtist && (
        <Input
          aria-label={`Artist for question ${question.number}`}
          placeholder="The artist"
          value={artist}
          maxLength={100}
          enterKeyHint="done"
          disabled={disabled}
          onChange={(event) => setArtist(event.target.value)}
        />
      )}
      {question.musicAsk === "both" && (
        <p className="text-sm text-ink-600">
          1 point each. Answer one if you only know one.
        </p>
      )}
      <Button type="submit" disabled={disabled}>Submit answer</Button>
    </form>
  );
}
