"use client";

import { useEffect, useRef, useState } from "react";
import type { VenueView } from "../venueView/venue";
import { createVenueSound, type VenueCue, type VenueSoundEngine } from "./venueSound";
import { useCountdown } from "../timing/useCountdown";

const SOUND_KEY = "tn-venue-sound";
/** The clock ticks in the last this many seconds. */
const TICK_SECONDS = 5;

/** The parts of the venue view that make a sound when they change. */
export type SoundSnapshot = {
  gameId: string;
  teamCount: number;
  /** Which question is on screen, or null. */
  questionKey: string | null;
  /** The host has revealed the open question's answer, or a marked round's results: both get the drumroll. */
  isAnswerShown: boolean;
  /** The podium place revealed (1 to 3), or null. */
  revealPlace: number | null;
};

export function soundSnapshot(view: VenueView | null | undefined): SoundSnapshot | null {
  if (!view) return null;
  return {
    gameId: view.gameId,
    teamCount: view.teams.length,
    questionKey: view.question ? `${view.question.number}:${view.question.text}` : null,
    isAnswerShown: !!(view.question?.answer || view.question?.answerOrder) || view.resultsShown,
    revealPlace: view.reveal?.place ?? null,
  };
}

/**
 * Which sounds a change in the view calls for. The first view (or a different game) is a baseline, not news:
 * a screen opened mid-question stays quiet until something changes.
 */
export function cuesForChange(previous: SoundSnapshot | null, next: SoundSnapshot | null): VenueCue[] {
  if (!previous || !next || previous.gameId !== next.gameId) return [];
  const cues: VenueCue[] = [];
  if (next.teamCount > previous.teamCount) cues.push("pop");
  if (next.questionKey !== null && next.questionKey !== previous.questionKey) cues.push("newQuestion");
  if (next.isAnswerShown && !previous.isAnswerShown) cues.push("answer");
  if (next.revealPlace !== null && next.revealPlace !== previous.revealPlace) cues.push(`reveal${next.revealPlace as 1 | 2 | 3}`);
  return cues;
}

/**
 * Sound for the venue screen: a lobby tune, a pop for each new team, a ticking clock, and cues for
 * questions, answers and the podium. Browsers only allow sound after a tap, so it starts off and
 * the toggle's tap unlocks it. `createEngine` is for tests.
 */
export function useVenueSound(view: VenueView | null | undefined, createEngine: () => VenueSoundEngine = createVenueSound) {
  const engine = useRef<VenueSoundEngine | null>(null);
  const [isSoundOn, setIsSoundOn] = useState(false);
  const getEngine = () => (engine.current ??= createEngine());

  useEffect(() => {
    let wasOn = false;
    try {
      wasOn = localStorage.getItem(SOUND_KEY) === "1";
    } catch {
      // Storage unavailable: sound stays off until the toggle is tapped.
    }
    // The choice is remembered, but the browser decides whether sound may start: the first tap anywhere unlocks it.
    const unlockOnTap = () => {
      void getEngine()
        .unlock()
        .then((unlocked) => setIsSoundOn(unlocked));
    };
    if (wasOn) {
      window.addEventListener("pointerdown", unlockOnTap, { once: true });
      window.addEventListener("keydown", unlockOnTap, { once: true });
    }
    return () => {
      window.removeEventListener("pointerdown", unlockOnTap);
      window.removeEventListener("keydown", unlockOnTap);
      engine.current?.dispose();
      engine.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const toggleSound = async () => {
    if (isSoundOn) {
      setIsSoundOn(false);
      engine.current?.stopLobbyTune();
      remember(false);
      return;
    }
    const unlocked = await getEngine().unlock();
    setIsSoundOn(unlocked);
    remember(unlocked);
  };

  const snapshot = soundSnapshot(view);
  const previous = useRef<SoundSnapshot | null>(null);
  const gameId = snapshot?.gameId;
  const teamCount = snapshot?.teamCount;
  const questionKey = snapshot?.questionKey ?? null;
  const isAnswerShown = snapshot?.isAnswerShown;
  const revealPlace = snapshot?.revealPlace ?? null;
  useEffect(() => {
    const next = gameId === undefined ? null : ({ gameId, teamCount: teamCount ?? 0, questionKey, isAnswerShown: !!isAnswerShown, revealPlace } satisfies SoundSnapshot);
    const cues = cuesForChange(previous.current, next);
    previous.current = next;
    if (!isSoundOn) return;
    cues.forEach((cue) => engine.current?.play(cue));
  }, [gameId, teamCount, questionKey, isAnswerShown, revealPlace, isSoundOn]);

  const isLobby = view?.phase === "lobby";
  useEffect(() => {
    if (!isSoundOn || !isLobby) return;
    engine.current?.startLobbyTune();
    return () => engine.current?.stopLobbyTune();
  }, [isSoundOn, isLobby]);

  // The same local clock the ring uses; the last 5 seconds tick and zero sounds the sting.
  const remaining = useCountdown(view?.secondsLeft ?? null, questionKey);
  const lastRemaining = useRef<number | null>(null);
  useEffect(() => {
    const before = lastRemaining.current;
    lastRemaining.current = remaining;
    if (!isSoundOn || remaining === null || remaining === before) return;
    if (remaining > 0 && remaining <= TICK_SECONDS) engine.current?.play("tick");
    else if (remaining === 0 && before !== null && before > 0) engine.current?.play("timesUp");
  }, [remaining, isSoundOn]);

  return { isSoundOn, toggleSound };
}

function remember(isOn: boolean) {
  try {
    localStorage.setItem(SOUND_KEY, isOn ? "1" : "0");
  } catch {
    // Not remembered, but still switched for this session.
  }
}
