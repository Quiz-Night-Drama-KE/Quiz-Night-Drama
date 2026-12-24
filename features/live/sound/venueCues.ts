import { DRUM_ROLL_MS } from "../venue/PlaceReveal";
import type { VenueCue } from "./venueSoundTypes";

/** What the cues need from the engine: the live audio nodes (they change as it unlocks and disposes) and its two building blocks. */
export type Synth = {
  readonly context: AudioContext | null;
  readonly master: GainNode | null;
  tone: (type: OscillatorType, frequency: number, start: number, length: number, volume: number) => void;
  burst: (start: number, length: number, volume: number, filter: BiquadFilterType, frequency: number) => void;
};

export function createCues(synth: Synth): Record<VenueCue, (now: number) => void> {
  const { tone, burst } = synth;
  /** A drum roll that swells for as long as the screen's roll, then a crash as the name appears; the winner's ends in a fanfare. */
  const rollThenCrash = (now: number, rollSeconds: number, isWinner: boolean) => {
    const hits = Math.round(rollSeconds * 16);
    for (let hit = 0; hit < hits; hit++) {
      burst(now + (hit / hits) * rollSeconds, 0.09, 0.04 + 0.12 * (hit / hits), "bandpass", 220);
    }
    const crash = now + rollSeconds;
    burst(crash, 1.8, 0.16, "highpass", 6000);
    tone("triangle", 196, crash, 0.5, 0.12);
    if (isWinner) [523, 659, 784, 1047].forEach((frequency, index) => tone("triangle", frequency, crash + 0.1 + index * 0.12, 0.5, 0.14));
  };
  return {
    pop: (now) => {
      const { context, master } = synth;
      if (!context || !master) return;
      const oscillator = context.createOscillator();
      const gain = context.createGain();
      oscillator.type = "sine";
      oscillator.frequency.setValueAtTime(520, now);
      oscillator.frequency.exponentialRampToValueAtTime(1100, now + 0.08);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(0.2, now + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.14);
      oscillator.connect(gain).connect(master);
      oscillator.start(now);
      oscillator.stop(now + 0.2);
    },
    tick: (now) => {
      tone("square", 1400, now, 0.05, 0.08);
    },
    timesUp: (now) => {
      tone("sawtooth", 440, now, 0.18, 0.12);
      tone("sawtooth", 330, now + 0.18, 0.18, 0.12);
      tone("sawtooth", 220, now + 0.36, 0.5, 0.14);
    },
    newQuestion: (now) => {
      burst(now, 0.4, 0.07, "bandpass", 1800);
      tone("sine", 1047, now + 0.25, 0.7, 0.16);
      tone("sine", 1568, now + 0.3, 0.8, 0.1);
    },
    answer: (now) => {
      [523, 659, 784, 1047].forEach((frequency, index) => {
        tone("triangle", frequency, now + index * 0.11, 0.3, 0.14);
      });
      [523, 659, 784].forEach((frequency) => tone("triangle", frequency, now + 0.5, 0.7, 0.1));
    },
    reveal3: (now) => rollThenCrash(now, DRUM_ROLL_MS[3] / 1000, false),
    reveal2: (now) => rollThenCrash(now, DRUM_ROLL_MS[2] / 1000, false),
    reveal1: (now) => rollThenCrash(now, DRUM_ROLL_MS[1] / 1000, true),
  };
}
