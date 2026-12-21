"use client";

import { SlideText } from "@/components/ui/layout/slide-text";
import { Textarea } from "@/components/ui/inputs/textarea";
import { FormatToolbar } from "../editor/FormatToolbar";
import { type DraftFieldsProps, DraftInput, QuestionPart, replaceAt } from "../editor/QuestionPart";
import { SlideImagePicker } from "./SlideImagePicker";

type InfoSlideFieldsProps = Omit<DraftFieldsProps, "aiFor"> & { orgId: string; /** A poll is an info slide with its check-in on: the choices replace the check-in switch. */ isPoll?: boolean };

/** Info slides: formatted text and an optional image. A poll adds 2 to 4 choices teams answer on their phones. */
export function InfoSlideFields({ ids, draft, update, orgId, isPoll = false }: Readonly<InfoSlideFieldsProps>) {
  return (
    <>
      <QuestionPart tone="accepted" label={isPoll ? "More detail" : "Text"} hint={isPoll ? "Optional. **bold**, *italic*, - for bullets" : "**bold**, *italic*, - for bullets"} labelFor={`${ids}-body`}>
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
      {isPoll && (
        <QuestionPart tone="mixed" label="Choices" hint="2 to 4 choices. Not scored">
          <div className="grid gap-2 min-[521px]:grid-cols-2">
            {draft.checkinOptions.map((option, index) => (
              <DraftInput
                key={`${ids}-checkin-${index}`}
                id={`${ids}-checkin-${index}`}
                value={option}
                placeholder={index < 2 ? `Choice ${index + 1}` : `Choice ${index + 1} (optional)`}
                aria-label={`Poll choice ${index + 1}`}
                onValueChange={(value) => update({ checkinOptions: replaceAt(draft.checkinOptions, index, value) })}
              />
            ))}
          </div>
        </QuestionPart>
      )}
    </>
  );
}
