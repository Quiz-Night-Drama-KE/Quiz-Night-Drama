"use client";

import { useEffect, useRef, useState } from "react";
import type { VenueView } from "../venueView/venue";
import { createVenueSound, type VenueCue, type VenueSoundEngine } from "./venueSound";
import { useCountdown } from "../timing/useCountdown";

const SOUND_KEY = "tn-venue-sound";
const TICK_SECONDS = 5;

export type SoundSnapshot = {
  gameId: string;
  teamCount: number;
  questionKey: string | null;
  isAnswerShown: boolean;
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

export function cuesForChange(previous: SoundSnapshot | null, next: SoundSnapshot | null): VenueCue[] {
  if (!previous || !next || previous.gameId !== next.gameId) return [];
  const cues: VenueCue[] = [];
  if (next.teamCount > previous.teamCount) cues.push("pop");
  if (next.questionKey !== null && next.questionKey !== previous.questionKey) cues.push("newQuestion");
  if (next.isAnswerShown && !previous.isAnswerShown) cues.push("answer");
  if (next.revealPlace !== null && next.revealPlace !== previous.revealPlace) cues.push(`reveal${next.revealPlace as 1 | 2 | 3}`);
  return cues;
}

export function useVenueSound(view: VenueView | null | undefined, createEngine: () => VenueSoundEngine = createVenueSound) {
  const engine = useRef<VenueSoundEngine | null>(null);
  const [isSoundOn, setIsSoundOn] = useState(false);
  const getEngine = () => (engine.current ??= createEngine());

  useEffect(() => {
    let wasOn = false;
    try {
      wasOn = localStorage.getItem(SOUND_KEY) === "1";
    } catch {
    }
    // fact: Browsers only allow sound to start after a tap or key press.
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
  }
}
