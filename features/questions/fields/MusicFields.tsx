"use client";

import { ToggleGroup, ToggleGroupItem } from "@/components/ui/inputs/toggle-group";
import { MUSIC_PROMPTS } from "@/lib/questions/music";
import type { MusicAsk } from "@/lib/questions/types";
import { MusicClipFields } from "./MusicClipFields";
import { PartFields } from "./MusicPartFields";
import { attentionFor, type DraftFieldsProps, QuestionPart } from "../editor/QuestionPart";

const ASK_LABELS: Record<MusicAsk, string> = { song: "The song", artist: "The artist", both: "Both (1 point each)" };
const PILL =
  "min-h-8 rounded-pill border-[1.5px] border-ink-200 bg-white px-3 text-ink-900 hover:bg-white hover:text-ink-900 data-pressed:border-indigo-700 data-pressed:bg-indigo-50 data-pressed:text-indigo-700";

/**
 * A music question: what teams name and the accepted answers. The host plays the song themselves,
 * usually from YouTube on their own device; a clip the app plays instead is optional, folded away below.
 */
export function MusicFields({ ids, draft, update, attention }: Readonly<DraftFieldsProps>) {
  const answerNote = attentionFor(ids, attention, "correct");

  const changeAsk = (musicAsk: MusicAsk) => {
    // Keep the host's own wording; swap the prompt only while it's still one of ours.
    const isOurPrompt = !draft.text.trim() || Object.values(MUSIC_PROMPTS).includes(draft.text.trim());
    update({ musicAsk, ...(isOurPrompt ? { text: MUSIC_PROMPTS[musicAsk] } : {}) });
  };

  return (
    <>
      <QuestionPart tone="mixed" label="Teams name">
        <ToggleGroup
          aria-label="Teams name"
          value={[draft.musicAsk]}
          onValueChange={(values: string[]) => {
            const ask = values.at(-1) as MusicAsk | undefined;
            if (ask) changeAsk(ask);
          }}
          className="flex-wrap gap-1.5"
        >
          {(Object.keys(ASK_LABELS) as MusicAsk[]).map((ask) => (
            <ToggleGroupItem key={ask} value={ask} size="sm" className={PILL}>
              {ASK_LABELS[ask]}
            </ToggleGroupItem>
          ))}
        </ToggleGroup>
      </QuestionPart>

      {draft.musicAsk !== "artist" && (
        <PartFields
          ids={ids}
          name="song"
          label="Song title"
          placeholder="e.g. Unbwogable"
          answer={draft.song}
          alts={draft.songAlts}
          onAnswer={(song) => update({ song })}
          onAlts={(songAlts) => update({ songAlts })}
          attention={answerNote}
        />
      )}
      {draft.musicAsk !== "song" && (
        <PartFields
          ids={ids}
          name="artist"
          label="Artist"
          placeholder="e.g. Gidi Gidi Maji Maji"
          answer={draft.artist}
          alts={draft.artistAlts}
          onAnswer={(artist) => update({ artist })}
          onAlts={(artistAlts) => update({ artistAlts })}
        />
      )}

      <MusicClipFields ids={ids} draft={draft} update={update} />
    </>
  );
}
