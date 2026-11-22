"use client";

import { Checkbox } from "@/components/ui/checkbox";
import { SlideText } from "@/components/ui/slide-text";
import { Textarea } from "@/components/ui/textarea";
import { FormatToolbar } from "./FormatToolbar";
import { type DraftFieldsProps, DraftInput, QuestionPart, replaceAt } from "./QuestionPart";
import { SlideImagePicker } from "./SlideImagePicker";

type InfoSlideFieldsProps = Omit<DraftFieldsProps, "aiFor"> & { orgId: string };

/** Info slides: formatted text, an optional image and an optional check-in poll. */
export function InfoSlideFields({ ids, draft, update, orgId }: Readonly<InfoSlideFieldsProps>) {
  return (
    <>
      <QuestionPart tone="accepted" label="Text" hint="**bold**, *italic*, - for bullets" labelFor={`${ids}-body`}>
        <FormatToolbar textareaId={`${ids}-body`} value={draft.body} onChange={(body) => update({ body })} />
        <Textarea id={`${ids}-body`} rows={4} value={draft.body} placeholder="e.g. **Happy hour** till 9pm" onChange={(event) => update({ body: event.target.value })} />
        {draft.body.trim() && (
          <div className="rounded-md border border-ink-200 bg-ink-50 px-3 py-2 text-sm" aria-label="Preview">
            <SlideText text={draft.body} />
          </div>
        )}
      </QuestionPart>
      <QuestionPart tone="mixed" label="Image" hint="Optional. Shown on the venue screen and phones">
        <SlideImagePicker orgId={orgId} path={draft.image} onChange={(image) => update({ image })} />
      </QuestionPart>
      <QuestionPart tone="mixed" label="Check-in" hint="Optional. Not scored">
        <label className="flex items-center gap-2 text-[0.92rem]">
          <Checkbox checked={draft.checkinOn} onCheckedChange={(checked) => update({ checkinOn: checked })} />
          Ask teams a quick check-in on their phones
        </label>
        {draft.checkinOn && (
          <div className="grid gap-2 min-[521px]:grid-cols-2">
            {draft.checkinOptions.map((option, index) => (
              <DraftInput
                key={`${ids}-checkin-${index}`}
                id={`${ids}-checkin-${index}`}
                value={option}
                placeholder={index < 2 ? `Choice ${index + 1}` : `Choice ${index + 1} (optional)`}
                aria-label={`Check-in choice ${index + 1}`}
                onValueChange={(value) => update({ checkinOptions: replaceAt(draft.checkinOptions, index, value) })}
              />
            ))}
          </div>
        )}
      </QuestionPart>
    </>
  );
}
