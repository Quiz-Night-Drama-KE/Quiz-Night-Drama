"use client";

import { CheckIcon, LoaderCircleIcon, PlusIcon, SparklesIcon, XIcon } from "@/components/icons";
import { useId, useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Notice } from "@/components/ui/notice";
import { Toggle } from "@/components/ui/toggle";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { suggestForEditor } from "@/features/ai/actions";
import { FormMessage } from "@/features/auth/FormMessage";
import { saveQuestion, type VenueRepeat } from "@/features/night-plan/actions";
import { mergeSuggestion } from "@/lib/ai/editorSuggestion";
import type { FieldTask } from "@/lib/ai/prompts";
import { cn } from "@/lib/utils";
import { draftFromQuestion, emptyDraft, type QuestionDraft, questionFromDraft } from "@/lib/questions/draft";
import { QUESTION_TYPES, type Question, type QuestionType } from "@/lib/questions/types";
import { QUESTION_TYPE_TILE_ICONS } from "@/components/icons";
import { QUESTION_TYPE_INFO } from "./questionTypes";
import { SlideImagePicker } from "./SlideImagePicker";
import { SlideText } from "@/components/ui/slide-text";
import { applyFormat } from "@/lib/format/slideText";
import { BoldIcon, BulletListIcon, ItalicIcon } from "@/components/icons";

const FORMATS = [
  { format: "bold", label: "Bold", icon: BoldIcon },
  { format: "italic", label: "Italic", icon: ItalicIcon },
  { format: "list", label: "Bullet list", icon: BulletListIcon },
] as const;

/** B / I / list buttons that add markdown-style markers around the textarea selection. */
function FormatToolbar({ textareaId, value, onChange }: { textareaId: string; value: string; onChange: (value: string) => void }) {
  const apply = (format: (typeof FORMATS)[number]["format"]) => {
    const field = document.getElementById(textareaId) as HTMLTextAreaElement | null;
    const result = applyFormat(value, field?.selectionStart ?? value.length, field?.selectionEnd ?? value.length, format);
    onChange(result.text);
    requestAnimationFrame(() => {
      field?.focus();
      field?.setSelectionRange(result.start, result.end);
    });
  };
  return (
    <div role="toolbar" aria-label="Text formatting" aria-controls={textareaId} className="mb-1.5 flex gap-1">
      {FORMATS.map(({ format, label, icon: Icon }) => (
        <Button key={format} type="button" variant="outline" size="icon-sm" aria-label={label} title={label} onClick={() => apply(format)}>
          <Icon aria-hidden />
        </Button>
      ))}
    </div>
  );
}

export type EditorTarget = {
  nightId: string;
  /** The night's organization, for storing slide images in its folder. */
  orgId: string;
  roundId: string;
  roundNumber: number;
  topic: string;
  plannedCount: number;
  /** How many questions the round has now. */
  questionCount: number;
  /** When editing: the question and its id. */
  existing?: { id: string; question: Question };
};

/** Colour-coded parts: indigo question, green correct answer, red wrong answers, cyan other accepted answers. */
const TONES = {
  question: "border-indigo-200 [&>header]:bg-indigo-50 [&>header]:text-indigo-700",
  correct: "border-mint-400 [&>header]:bg-mint-100 [&>header]:text-mint-700",
  wrong: "border-red-200 [&>header]:bg-red-50 [&>header]:text-red-700",
  accepted: "border-cyan-200 [&>header]:bg-cyan-50 [&>header]:text-cyan-700",
  mixed: "border-ink-200 [&>header]:bg-ink-50 [&>header]:text-ink-900",
} as const;

type AiHelp = { onGenerate: () => void; isBusy: boolean; isDisabled: boolean };

type PartProps = { tone: keyof typeof TONES; label: string; hint?: string; labelFor?: string; ai?: AiHelp; children: React.ReactNode };

function QuestionPart({ tone, label, hint, labelFor, ai, children }: PartProps) {
  const Label = labelFor ? "label" : "span";
  return (
    <section className={cn("overflow-hidden rounded-md border-2 bg-white", TONES[tone])}>
      <header className="flex flex-wrap items-center justify-between gap-x-3 px-3 py-1.5 text-[0.9rem] font-extrabold">
        <span className="flex flex-wrap items-baseline gap-x-2">
          <Label htmlFor={labelFor}>{label}</Label>
          {hint && <small className="text-[0.8rem] font-normal text-ink-600">{hint}</small>}
        </span>
        {ai && (
          <Button variant="link" size="sm" disabled={ai.isDisabled} onClick={ai.onGenerate} aria-label={`Generate ${label.toLowerCase()} with AI`}>
            {ai.isBusy ? <LoaderCircleIcon aria-hidden className="animate-spin" /> : <SparklesIcon aria-hidden />}
            {ai.isBusy ? "Writing…" : "Generate with AI"}
          </Button>
        )}
      </header>
      <div className="grid gap-2 px-3 pt-2.5 pb-3">{children}</div>
    </section>
  );
}

type EditorFormProps = { target: EditorTarget; lastType: QuestionType; onTypeChosen: (type: QuestionType) => void; onDone: () => void };

function EditorForm({ target, lastType, onTypeChosen, onDone }: EditorFormProps) {
  const ids = useId();
  const isEditing = !!target.existing;
  const [draft, setDraft] = useState<QuestionDraft>(() =>
    target.existing ? draftFromQuestion(target.existing.question) : emptyDraft(lastType),
  );
  const [savedHere, setSavedHere] = useState(0);
  const [problem, setProblem] = useState("");
  const [isPending, startTransition] = useTransition();
  const [aiTask, setAiTask] = useState<FieldTask | null>(null);

  const questionNumber = target.questionCount + savedHere + 1;
  const isLastInRound = questionNumber >= target.plannedCount;
  const update = (change: Partial<QuestionDraft>) => {
    setDraft((previous) => ({ ...previous, ...change }));
    setProblem("");
    setVenueRepeat(null);
  };
  const t = draft.type;

  const askAi = async (task: FieldTask) => {
    setAiTask(task);
    setProblem("");
    const result = await suggestForEditor({ nightId: target.nightId, roundId: target.roundId, task, draft });
    setAiTask(null);
    if (result.error || !result.spec) {
      setProblem(result.error ?? "AI didn’t return a suggestion. Try again.");
      return;
    }
    const spec = result.spec;
    // Merge into the latest draft, in case the host kept typing while AI worked.
    setDraft((current) => (current.type === spec.type ? mergeSuggestion(current, spec, task) : current));
  };
  const aiFor = (task: FieldTask): AiHelp | undefined =>
    t === "info" ? undefined : { onGenerate: () => askAi(task), isBusy: aiTask === task, isDisabled: !!aiTask || isPending };

  const [venueRepeat, setVenueRepeat] = useState<VenueRepeat | null>(null);
  const save = (allowVenueRepeat = false) => {
    const result = questionFromDraft(draft);
    if ("problem" in result) {
      setProblem(result.problem);
      return;
    }
    startTransition(async () => {
      const response = await saveQuestion({
        nightId: target.nightId,
        roundId: target.roundId,
        questionId: target.existing?.id,
        question: result.question,
        allowVenueRepeat,
      });
      if (response.error) {
        setProblem(response.error);
        return;
      }
      if (response.venueRepeat) {
        setVenueRepeat(response.venueRepeat);
        return;
      }
      setVenueRepeat(null);
      if (isEditing || isLastInRound) {
        onDone();
        return;
      }
      // Next question: same type, empty fields.
      setSavedHere((count) => count + 1);
      setDraft(emptyDraft(draft.type));
      document.getElementById(`${ids}-text`)?.focus();
    });
  };

  const textInput = (id: string, value: string, onChange: (value: string) => void, placeholder: string, props: React.ComponentProps<typeof Input> = {}) => (
    <Input id={id} value={value} placeholder={placeholder} onChange={(event) => onChange(event.target.value)} {...props} />
  );

  return (
    <>
      <div className="grid gap-1">
        <DialogTitle>
          Round {target.roundNumber}: {target.topic}
        </DialogTitle>
        <DialogDescription>
          {isEditing ? "Edit question" : `Question ${questionNumber} of ${target.plannedCount}`}
        </DialogDescription>
      </div>

      <div className="grid gap-2">
        <span id={`${ids}-types`} className="text-sm font-bold">
          Question type
        </span>
        <ToggleGroup
          aria-labelledby={`${ids}-types`}
          value={[t]}
          onValueChange={(values: string[]) => {
            const type = values.at(-1) as QuestionType | undefined;
            if (!type) return;
            update({ type });
            onTypeChosen(type);
          }}
          className="grid w-full grid-cols-2 gap-1.5 min-[521px]:grid-cols-3"
        >
          {QUESTION_TYPES.map((type) => {
            const { label, hint, chip } = QUESTION_TYPE_INFO[type];
            const Icon = QUESTION_TYPE_TILE_ICONS[type];
            return (
              <ToggleGroupItem key={type} value={type} variant="tile" size="sm" title={hint} className="py-1.5 text-[0.9rem]">
                <span
                  className={cn(
                    "grid size-8 shrink-0 place-items-center rounded-sm",
                    {
                      button: "bg-type-button-bg text-type-button-fg",
                      checkbox: "bg-type-checkbox-bg text-type-checkbox-fg",
                      reorder: "bg-type-reorder-bg text-type-reorder-fg",
                      range: "bg-type-range-bg text-type-range-fg",
                      typeanswer: "bg-type-typeanswer-bg text-type-typeanswer-fg",
                      "info-slide": "bg-type-info-bg text-type-info-fg",
                    }[chip],
                  )}
                >
                  <Icon aria-hidden className="size-5" />
                </span>
                {label}
              </ToggleGroupItem>
            );
          })}
        </ToggleGroup>
      </div>

      <QuestionPart tone="question" label={t === "info" ? "Title" : "Question"} labelFor={`${ids}-text`} ai={aiFor("question")}>
        <Textarea id={`${ids}-text`} rows={2} value={draft.text} placeholder="Required" onChange={(event) => update({ text: event.target.value })} />
      </QuestionPart>

      {t === "button" && (
        <>
          <QuestionPart tone="correct" label="Correct answer" labelFor={`${ids}-correct`} ai={aiFor("correct")}>
            {textInput(`${ids}-correct`, draft.correct, (correct) => update({ correct }), "Required")}
          </QuestionPart>
          <QuestionPart tone="wrong" label="Wrong answers" hint="Teams see all four in a random order" ai={aiFor("wrong")}>
            {draft.wrong.map((wrong, index) => (
              <div key={index} className="contents">
                {textInput(
                  `${ids}-wrong-${index}`,
                  wrong,
                  (value) => update({ wrong: draft.wrong.map((item, at) => (at === index ? value : item)) as QuestionDraft["wrong"] }),
                  "Required",
                  { "aria-label": `Wrong answer ${index + 1}` },
                )}
              </div>
            ))}
          </QuestionPart>
        </>
      )}

      {t === "checkbox" && (
        <QuestionPart tone="mixed" label="Answers" hint="Tap a label to mark it correct or wrong" ai={aiFor("options")}>
          {draft.checkboxOptions.map((option, index) => (
            <div key={index} className="flex items-center gap-2">
              <Toggle
                pressed={option.isCorrect}
                onPressedChange={(isCorrect) =>
                  update({ checkboxOptions: draft.checkboxOptions.map((item, at) => (at === index ? { ...item, isCorrect } : item)) })
                }
                aria-label={`Option ${index + 1} is ${option.isCorrect ? "correct" : "wrong"}. Change it.`}
                size="sm"
                className="w-25 shrink-0 justify-center rounded-pill border-2 border-red-200 bg-red-50 text-[0.82rem] text-red-700 hover:bg-red-50 hover:text-red-700 data-pressed:border-mint-400 data-pressed:bg-mint-100 data-pressed:text-mint-700"
              >
                {option.isCorrect ? <CheckIcon aria-hidden className="size-4" /> : <XIcon aria-hidden className="size-4" />}
                {option.isCorrect ? "Correct" : "Wrong"}
              </Toggle>
              {textInput(
                `${ids}-option-${index}`,
                option.text,
                (text) => update({ checkboxOptions: draft.checkboxOptions.map((item, at) => (at === index ? { ...item, text } : item)) }),
                "Required",
                { "aria-label": `Option ${index + 1}` },
              )}
            </div>
          ))}
        </QuestionPart>
      )}

      {t === "typeanswer" && (
        <>
          <QuestionPart tone="correct" label="Correct answer" labelFor={`${ids}-correct`} ai={aiFor("correct")}>
            {textInput(`${ids}-correct`, draft.correct, (correct) => update({ correct }), "Required")}
          </QuestionPart>
          <QuestionPart tone="accepted" label="Other accepted answers" hint="Small typos are accepted anyway" ai={aiFor("alternatives")}>
            {draft.alts.map((alt, index) => (
              <div key={index} className="contents">
                {textInput(
                  `${ids}-alt-${index}`,
                  alt,
                  (value) => update({ alts: draft.alts.map((item, at) => (at === index ? value : item)) }),
                  "Optional, e.g. a nickname or spelling",
                  { "aria-label": `Other accepted answer ${index + 1}` },
                )}
              </div>
            ))}
            <Button type="button" variant="link" size="sm" className="justify-self-start" onClick={() => update({ alts: [...draft.alts, ""] })}>
              <PlusIcon aria-hidden />
              Add another
            </Button>
          </QuestionPart>
        </>
      )}

      {t === "range" && (
        <>
          <QuestionPart tone="correct" label="Correct number" ai={aiFor("correct")}>
            <div className="grid gap-2 min-[521px]:grid-cols-2">
              {textInput(`${ids}-value`, draft.value, (value) => update({ value }), "Required", { inputMode: "decimal", "aria-label": "Correct number" })}
              {textInput(`${ids}-unit`, draft.unit, (unit) => update({ unit }), "Unit, optional: km, years, %", { "aria-label": "Unit" })}
            </div>
          </QuestionPart>
          <QuestionPart tone="accepted" label="Accepted range" hint="Anything from the lowest to the highest counts as right">
            <div className="grid gap-2 min-[521px]:grid-cols-2">
              {textInput(`${ids}-min`, draft.min, (min) => update({ min }), "Lowest accepted", { inputMode: "decimal", "aria-label": "Accept from" })}
              {textInput(`${ids}-max`, draft.max, (max) => update({ max }), "Highest accepted", { inputMode: "decimal", "aria-label": "Accept up to" })}
            </div>
          </QuestionPart>
        </>
      )}

      {t === "reorder" && (
        <QuestionPart tone="correct" label="Items in the correct order" hint="Teams see them shuffled" ai={aiFor("items")}>
          {draft.items.map((item, index) => (
            <div key={index} className="flex items-center gap-2">
              <span aria-hidden className="grid size-7 shrink-0 place-items-center rounded-full bg-mint-100 font-extrabold text-mint-700">
                {index + 1}
              </span>
              {textInput(
                `${ids}-item-${index}`,
                item,
                (value) => update({ items: draft.items.map((current, at) => (at === index ? value : current)) as QuestionDraft["items"] }),
                index < 2 ? "Required" : "Optional",
                { "aria-label": `Item ${index + 1}` },
              )}
            </div>
          ))}
        </QuestionPart>
      )}

      {t === "info" && (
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
            <SlideImagePicker orgId={target.orgId} path={draft.image} onChange={(image) => update({ image })} />
          </QuestionPart>
          <QuestionPart tone="mixed" label="Check-in" hint="Optional. Not scored">
            <label className="flex items-center gap-2 text-[0.92rem]">
              <Checkbox checked={draft.checkinOn} onCheckedChange={(checked) => update({ checkinOn: checked })} />
              Ask teams a quick check-in on their phones
            </label>
            {draft.checkinOn && (
              <div className="grid gap-2 min-[521px]:grid-cols-2">
                {draft.checkinOptions.map((option, index) => (
                  <div key={index} className="contents">
                    {textInput(
                      `${ids}-checkin-${index}`,
                      option,
                      (value) => update({ checkinOptions: draft.checkinOptions.map((item, at) => (at === index ? value : item)) as QuestionDraft["checkinOptions"] }),
                      index < 2 ? "Required" : "Optional",
                      { "aria-label": `Check-in choice ${index + 1}` },
                    )}
                  </div>
                ))}
              </div>
            )}
          </QuestionPart>
        </>
      )}

      {t !== "info" && (
        <Button variant="accent" size="lg" disabled={!!aiTask || isPending} onClick={() => askAi("all")}>
          {aiTask === "all" ? <LoaderCircleIcon aria-hidden className="animate-spin" /> : <SparklesIcon aria-hidden />}
          {aiTask === "all" ? "Filling in…" : "Autocomplete with AI"}
        </Button>
      )}

      <FormMessage>{problem}</FormMessage>
      {venueRepeat && (
        <Notice
          tone="warning"
          title="Already asked at this venue"
          action={
            <Button variant="outline" size="sm" disabled={isPending} onClick={() => save(true)}>
              Save anyway
            </Button>
          }
        >
          “{venueRepeat.text}” was asked here on{" "}
          {new Date(`${venueRepeat.usedOn}T12:00:00`).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })}. The same regulars may remember it.
        </Notice>
      )}

      <DialogFooter>
        <DialogClose render={<Button variant="ghost" />}>Cancel</DialogClose>
        <Button onClick={() => save()} disabled={isPending || !!aiTask}>
          {isPending ? "Saving…" : isEditing ? "Save changes" : isLastInRound ? "Save and finish round" : "Save and next question"}
        </Button>
      </DialogFooter>
    </>
  );
}

type QuestionEditorProps = { target: EditorTarget | null; onClose: () => void };

/** The question editor drawer. Open it by passing a target; close by setting it to null. */
export function QuestionEditor({ target, onClose }: QuestionEditorProps) {
  // New questions start with the type the host used last.
  const [lastType, setLastType] = useState<QuestionType>("button");
  return (
    <Dialog open={!!target} onOpenChange={(open) => !open && onClose()}>
      <DialogContent>
        {target && (
          <EditorForm
            key={`${target.roundId}:${target.existing?.id ?? "new"}`}
            target={target}
            lastType={lastType}
            onTypeChosen={setLastType}
            onDone={onClose}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}
