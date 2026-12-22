import type { Question } from "@/lib/questions/types";
import type { AiQuestionType } from "./questionSpec";

/** Bump when a prompt changes meaningfully, so stored AI output can be traced to the prompt that wrote it. */
export const PROMPT_VERSION = "2026-12-22";

export const SYSTEM_PROMPT = `You help quiz hosts in Nairobi, Kenya prepare quiz nights. The host reads the questions aloud and teams answer on their phones, so questions must be clear when heard once, have one defensible answer, and suit a mixed crowd.
Only state facts you are confident are true. When something may have changed recently or you aren't sure, say so rather than guess. The host reviews everything you write before it is used.`;

const TYPE_RULES = `Question types and the fields each one uses (leave the other fields empty, and value/min/max null):
- button: 4 distinct options in "options", exactly one correct, copied exactly into "answer".
- checkbox: 4 distinct options in "options"; "answers" lists every correct option (1 to 3), copied exactly.
- reorder: 2 to 4 items in "items", in the correct order; the question says what the order is (oldest first, north to south, and so on).
- range: only for numbers nobody could know exactly, where being close is fair (a temperature, a distance, a height, a population, a price). Give the best figure in "value", a fair accepted range from "min" to "max" around it (min below max, wider for large numbers), and "unit" if it helps. Never use range for a number with one exact answer: a count (countries in Africa, planets, a king's children), a year or date, a score or a record. Those are typeanswer (or button), because a number above or below the right one is simply wrong.
- typeanswer: a short answer (1 to 4 words) in "answer", with other accepted spellings or forms in "alternatives".`;

const formatToday = (today: Date) => today.toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });

const listOrNone = (lines: string[]) => (lines.length ? lines.map((line) => `- ${line}`).join("\n") : "(none)");

export type GenerateRequest = {
  topic: string;
  count: number;
  type: AiQuestionType | "mixed";
  notes: string;
  /** Questions to avoid repeating or closely rephrasing. */
  existing: string[];
  /** Questions already asked at this night's venue: never repeat these. */
  usedAtVenue?: string[];
  /** What the host has rejected before (see lib/ai/rejections.ts). */
  feedback?: string;
  today: Date;
};

export function generatePrompt(request: GenerateRequest): string {
  const typeLine =
    request.type === "mixed"
      ? "Choose the type that suits each question best, and use a variety of types across the round."
      : `Every question is type "${request.type}".`;
  return `Today is ${formatToday(request.today)}. Write exactly ${request.count} questions for the round "${request.topic}".
Give the round a Kenyan context where it fits the topic: Kenyan people, places, music, sport, media and events.
${typeLine}
For button and checkbox questions, wrong options must be plausible and of the same kind, and the correct option's position should vary.
${request.notes ? `Host's notes for this round: ${request.notes}\n` : ""}
${TYPE_RULES}

Set "confidence" to "low" when a fact is time-sensitive, may have changed recently, or you aren't certain, and explain why in "check" for the host. Otherwise set it to "high" and leave "check" empty.

${request.feedback ? `${request.feedback}\n\n` : ""}${request.usedAtVenue?.length ? `These were already asked at this venue. The same crowd will be there, so never repeat or rephrase them:\n${listOrNone(request.usedAtVenue)}\n\n` : ""}Don't repeat or closely rephrase these existing questions:
${listOrNone(request.existing)}`;
}

export type FieldTask = "question" | "correct" | "wrong" | "options" | "alternatives" | "items" | "all";

const FIELD_TASKS: Record<FieldTask, string> = {
  question: "Write the question. If the draft already has an answer, write a question that the answer is correct for, and keep the answer.",
  correct: "Give the correct answer to the draft's question.",
  wrong: "Give 3 plausible wrong options of the same kind as the correct answer. Put the correct answer in \"answer\" and all 4 in \"options\".",
  options: "Give exactly 4 options and list every correct one (1 to 3) in \"answers\". Keep any options the host already wrote.",
  alternatives: "List common other spellings, short forms or nicknames of the correct answer in \"alternatives\".",
  items: "Give 2 to 4 items, in the correct order, that fit the question.",
  all: "Fill in every empty part so the question is complete and correct. Keep everything the host already wrote.",
};

export type FieldRequest = {
  topic: string;
  notes: string;
  type: AiQuestionType;
  task: FieldTask;
  /** What the host has written so far, as JSON-friendly values. */
  draft: Record<string, unknown>;
  existing: string[];
  today: Date;
};

export function fieldPrompt(request: FieldRequest): string {
  return `Today is ${formatToday(request.today)}. The host is writing one ${request.type} question for the round "${request.topic}".
${request.notes ? `Host's notes for this round: ${request.notes}\n` : ""}
${TYPE_RULES}

The host's draft so far (empty fields haven't been written yet):
${JSON.stringify(request.draft)}

Task: ${FIELD_TASKS[request.task]}
Return the whole question as type "${request.type}", with the draft's existing parts unchanged unless the task says otherwise. Give it a Kenyan context where it fits.

Don't repeat or closely rephrase these existing questions:
${listOrNone(request.existing)}`;
}

/** What the model sees for each question when checking answers. */
function describeForCheck(question: Question, number: number): Record<string, unknown> {
  const base = { n: number, type: question.type, question: question.text };
  switch (question.type) {
    case "button":
      return { ...base, options: question.options, answer: question.answer };
    case "checkbox":
      return { ...base, options: question.options, correct_answers: question.answers };
    case "reorder":
      return { ...base, items_in_claimed_correct_order: question.items };
    case "range":
      return { ...base, correct_number: question.value, accepted_from: question.min, accepted_to: question.max, unit: question.unit ?? "" };
    case "typeanswer":
      return { ...base, answer: question.answer, also_accepted: question.alts };
    case "music":
      return { ...base, song: question.song?.answer ?? "", artist: question.artist?.answer ?? "" };
    case "info":
      return base;
  }
}

export function checkPrompt(questions: Question[], today: Date): string {
  return `Today is ${formatToday(today)}. Check whether each question's answer is correct as of today, and whether the question is fair to ask.
- "ok": you're confident the answer is correct and the question has one clear answer.
- "unsure": you can't confirm it, it depends on recent events you may not know about, or it's ambiguous.
- "wrong": you're confident the given answer is wrong.
Prefer "unsure" to guessing.
Write "note": one short sentence for the host. For "ok", a fact they could read out after the answer; otherwise, what's uncertain or wrong.
For "wrong", give "suggested_answer": for button, exactly one of the options (empty if none is right); for typeanswer, the answer; for range, the correct number. For checkbox and reorder, leave it empty and explain in the note.

Questions:
${JSON.stringify(questions.map((question, index) => describeForCheck(question, index + 1)))}`;
}

/** Asks for the correct answer to imported questions whose answer is missing. */
export function fillAnswersPrompt(questions: Record<string, unknown>[], today: Date): string {
  return `Today is ${formatToday(today)}. These quiz questions were imported without a known correct answer. Give the correct answer to each, in the question's own type.
${TYPE_RULES}
For button and checkbox, choose only from the given options and copy them exactly. For range, give the best figure with a fair range around it.
If a question has no clear correct answer, still give your best answer and set "confidence" to "low".
Return one result per question, with "n" matching the question's number.

Questions:
${JSON.stringify(questions)}`;
}
