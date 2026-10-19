"use client";

import { useEffect, useRef, useState } from "react";

const SOUND_KEY = "tn-sound";

/** A short two-note chime, made with Web Audio so there's no sound file to load. */
function chime(context: AudioContext) {
  const now = context.currentTime;
  [880, 1320].forEach((frequency, index) => {
    const oscillator = context.createOscillator();
    const gain = context.createGain();
    oscillator.type = "sine";
    oscillator.frequency.value = frequency;
    const start = now + index * 0.12;
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(0.25, start + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.25);
    oscillator.connect(gain).connect(context.destination);
    oscillator.start(start);
    oscillator.stop(start + 0.3);
  });
}

/**
 * Notices when a new question appears on a team's phone: vibrates, plays a chime
 * if the team turned sound on, and returns the new question's id to highlight.
 * Browsers only allow sound after a tap, so sound starts off and the toggle's tap unlocks it.
 */
/** questionIds is null until the phone has loaded the game, so the first load sets the baseline. */
export function useNewQuestionCue(questionIds: string[] | null) {
  const seen = useRef<Set<string> | null>(null);
  const audio = useRef<AudioContext | null>(null);
  const [isSoundOn, setIsSoundOn] = useState(false);
  const [newestId, setNewestId] = useState<string | null>(null);

  useEffect(() => {
    try {
      // Restore the team's choice; the AudioContext itself still waits for a tap.
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setIsSoundOn(localStorage.getItem(SOUND_KEY) === "1");
    } catch {
      // Storage unavailable: sound stays off.
    }
  }, []);

  const key = questionIds === null ? null : questionIds.join(",");
  useEffect(() => {
    if (key === null) return;
    const ids = key ? key.split(",") : [];
    if (seen.current === null) {
      // The first load isn't news: don't cue for questions already on screen.
      seen.current = new Set(ids);
      return;
    }
    const fresh = ids.filter((id) => !seen.current?.has(id));
    ids.forEach((id) => seen.current?.add(id));
    if (!fresh.length) return;
    setNewestId(fresh.at(-1) ?? null);
    navigator.vibrate?.(200);
    if (isSoundOn && audio.current) chime(audio.current);
  }, [key, isSoundOn]);

  const toggleSound = () => {
    const next = !isSoundOn;
    setIsSoundOn(next);
    try {
      localStorage.setItem(SOUND_KEY, next ? "1" : "0");
    } catch {
      // Not remembered, but still on for now.
    }
    if (next) {
      audio.current ??= new AudioContext();
      void audio.current.resume();
      chime(audio.current);
    }
  };

  return { newestId, isSoundOn, toggleSound };
}
