"use client";

import { useEffect, useState } from "react";
import { ChevronRightIcon, EyeIcon, EyeOffIcon } from "@/components/icons";

type PreviewQuestion = { round: number; topic: string; text: string; answer: string; answered: number };

const TEAMS = 12;
/** How long each question stays up before the preview moves on by itself. */
const QUESTION_MS = 6000;
/** How often one more team "answers" while a question is up. */
const TICK_MS = 900;

export const PREVIEW_QUESTIONS: PreviewQuestion[] = [
  { round: 3, topic: "Kenyan Music", text: "Name the duo behind the 2002 anthem “Unbwogable”.", answer: "Gidi Gidi Maji Maji", answered: 9 },
  { round: 4, topic: "World Geography", text: "What is the only sea without any land coastlines?", answer: "The Sargasso Sea", answered: 6 },
  { round: 1, topic: "Kenyan History", text: "In what year did Kenya gain independence?", answer: "1963", answered: 11 },
  { round: 2, topic: "Sports", text: "Who was the first person to run a marathon in under two hours?", answer: "Eliud Kipchoge", answered: 8 },
  { round: 5, topic: "Science", text: "What is the chemical symbol for gold?", answer: "Au", answered: 10 },
];

function prefersReducedMotion(): boolean {
  return typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches === true;
}

/**
 * The sign-in panel's sample of a live night: steps through five questions, with teams answering
 * as you watch. Hosts can skip ahead or reveal the answer. Pauses while hovered or focused,
 * and doesn't move on by itself for people who prefer reduced motion.
 */
export function LiveStagePreview() {
  const [index, setIndex] = useState(0);
  const [answered, setAnswered] = useState(Math.max(PREVIEW_QUESTIONS[0].answered - 4, 1));
  const [isRevealed, setIsRevealed] = useState(false);
  // Hover and focus pause separately: losing focus (say, clicking the card's text) mustn't resume while still hovered.
  const [isHovered, setIsHovered] = useState(false);
  const [isFocused, setIsFocused] = useState(false);
  const isPaused = isHovered || isFocused;
  const question = PREVIEW_QUESTIONS[index];

  const goTo = (next: number) => {
    const wrapped = next % PREVIEW_QUESTIONS.length;
    setIndex(wrapped);
    setAnswered(Math.max(PREVIEW_QUESTIONS[wrapped].answered - 4, 1));
    setIsRevealed(false);
  };

  // Teams trickle in until the question's final count.
  useEffect(() => {
    if (isPaused || answered >= question.answered) return;
    const timer = setTimeout(() => setAnswered((count) => count + 1), TICK_MS);
    return () => clearTimeout(timer);
  }, [answered, question.answered, isPaused]);

  // Then the next question comes up.
  useEffect(() => {
    if (isPaused || isRevealed || prefersReducedMotion()) return;
    const timer = setTimeout(() => goTo(index + 1), QUESTION_MS);
    return () => clearTimeout(timer);
  }, [index, isPaused, isRevealed]);

  return (
    <section
      aria-label="Live night preview"
      className="grid max-w-110 gap-3"
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      onFocus={() => setIsFocused(true)}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) setIsFocused(false);
      }}
    >
      <div className="flex items-center justify-between">
        <p className="text-sm font-bold text-ink-700">Live stage preview</p>
        <button
          type="button"
          onClick={() => goTo(index + 1)}
          className="inline-flex items-center gap-1 rounded-sm text-sm font-bold text-link hover:underline"
        >
          Next question <ChevronRightIcon aria-hidden className="size-3.5" />
        </button>
      </div>

      <figure className="m-0 grid gap-4 rounded-lg border border-ink-200 bg-white px-6 py-5 shadow-raised">
        <div className="flex items-center justify-between gap-3">
          <p className="font-display text-[0.95rem] font-semibold text-ink-600">
            Round {question.round}: {question.topic}
          </p>
          <span className="flex items-center gap-1.5 rounded-pill bg-pink-50 px-2.5 py-0.5 text-xs font-bold text-magenta-700">
            <span aria-hidden className="size-1.5 animate-pulse rounded-full bg-magenta-700" />
            Live
          </span>
        </div>

        {/* key restarts the fade for each new question */}
        <div key={index} className="flex items-center gap-4 animate-in fade-in-0 slide-in-from-right-2 duration-300">
          <span className="grid size-14 shrink-0 place-items-center rounded-full bg-pink-500 font-display text-2xl font-extrabold text-indigo-700 shadow-[0_0_0_4px_var(--white),0_0_0_6px_var(--indigo-700)]">
            {index + 1}
          </span>
          <p className="font-display text-[1.3rem] leading-tight font-extrabold">{question.text}</p>
        </div>

        <div
          role="progressbar"
          aria-label="Teams answered"
          aria-valuemin={0}
          aria-valuemax={TEAMS}
          aria-valuenow={answered}
          className="h-2 overflow-hidden rounded-pill bg-ink-100"
        >
          <i className="block h-full rounded-pill bg-cyan-500 transition-[width] duration-700 ease-out" style={{ width: `${(answered / TEAMS) * 100}%` }} />
        </div>
        <small className="text-sm text-ink-600">
          {answered} of {TEAMS} teams have answered
        </small>

        <div className="flex min-h-9 items-center justify-between gap-3 border-t border-ink-100 pt-3">
          <button
            type="button"
            aria-pressed={isRevealed}
            onClick={() => setIsRevealed((shown) => !shown)}
            className="inline-flex items-center gap-1.5 rounded-sm text-sm font-semibold text-ink-600 hover:text-ink-900"
          >
            {isRevealed ? <EyeOffIcon aria-hidden className="size-4" /> : <EyeIcon aria-hidden className="size-4" />}
            {isRevealed ? "Hide answer" : "Reveal answer"}
          </button>
          <p aria-live="polite" className="text-sm font-bold text-success">
            {isRevealed ? question.answer : ""}
          </p>
        </div>

        <div className="flex justify-center gap-1.5" role="group" aria-label="Choose a question">
          {PREVIEW_QUESTIONS.map((item, position) => (
            <button
              key={item.text}
              type="button"
              aria-label={`Question ${position + 1}`}
              aria-current={position === index ? "step" : undefined}
              onClick={() => goTo(position)}
              className="group/dot grid h-6 place-items-center px-0.5"
            >
              <span className={`block h-1.5 rounded-pill transition-all ${position === index ? "w-6 bg-indigo-700" : "w-1.5 bg-ink-200 group-hover/dot:bg-ink-400"}`} />
            </button>
          ))}
        </div>
      </figure>
    </section>
  );
}
