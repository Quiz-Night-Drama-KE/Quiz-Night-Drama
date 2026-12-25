import { SlideText } from "@/components/ui/layout/slide-text";
import { Toggle } from "@/components/ui/inputs/toggle";
import type { AnswerProps } from "./answerTypes";

/** Info slide: optional image and text, and a check-in poll when the host added one. The first tap locks in. */
export function InfoSlideAnswer({ question, onSave, disabled = false }: Readonly<AnswerProps>) {
  const saved = question.myAnswer;
  return (
    <div className="grid gap-2.5">
      {question.imageUrl && (
        // eslint-disable-next-line @next/next/no-img-element -- a host upload from Supabase Storage, already resized
        <img src={question.imageUrl} alt="" className="max-h-60 landscape:max-h-[40dvh] w-full rounded-md bg-ink-50 object-contain" />
      )}
      {question.body && <SlideText text={question.body} className="text-[0.95rem]" />}
      {question.checkinOptions && (
        <div className="grid gap-2">
          {question.checkinOptions.map((option) => (
            <Toggle key={option} variant="option" size="lg" disabled={disabled || !!saved} pressed={saved === option} onPressedChange={() => onSave(option)} className="data-pressed:bg-type-info-bg data-pressed:text-type-info-fg data-pressed:disabled:opacity-100">
              <span className="min-w-0 wrap-break-word">{option}</span>
            </Toggle>
          ))}
          {saved && <p className="text-sm text-ink-600">Locked in. Thanks!</p>}
        </div>
      )}
    </div>
  );
}
