import { createCues } from "./venueCues";
import type { VenueCue, VenueSoundEngine } from "./venueSoundTypes";

export type { VenueCue, VenueSoundEngine } from "./venueSoundTypes";

type AudioContextConstructor = typeof AudioContext;

function audioContextConstructor(): AudioContextConstructor | null {
  if (typeof window === "undefined") return null;
  return window.AudioContext ?? (window as unknown as { webkitAudioContext?: AudioContextConstructor }).webkitAudioContext ?? null;
}

/** Midi note number to frequency in Hz. */
const hz = (midi: number) => 440 * 2 ** ((midi - 69) / 12);

/** Lobby tune: four bars (C, Am, F, G), each a bass note and a rising arpeggio. */
const CHORDS = [
  { bass: 36, notes: [60, 64, 67, 72] },
  { bass: 33, notes: [57, 60, 64, 69] },
  { bass: 29, notes: [53, 57, 60, 65] },
  { bass: 31, notes: [55, 59, 62, 67] },
];
const STEP_SECONDS = 0.25;
const STEPS_PER_BAR = 8;
const ARPEGGIO_ORDER = [0, 1, 2, 3, 2, 1, 2, 1];
const LOBBY_VOLUME = 0.05;

/** Web Audio sounds, made from oscillators and noise so there are no files to load. Volumes are modest. */
export function createVenueSound(): VenueSoundEngine {
  let context: AudioContext | null = null;
  let master: GainNode | null = null;
  let noise: AudioBuffer | null = null;
  let lobbyTimer: ReturnType<typeof setInterval> | null = null;
  let nextStep = 0;
  let nextStepTime = 0;

  const isRunning = () => context?.state === "running";

  function ensureContext(): AudioContext | null {
    if (context) return context;
    const Constructor = audioContextConstructor();
    if (!Constructor) return null;
    context = new Constructor();
    master = context.createGain();
    master.gain.value = 0.6;
    master.connect(context.destination);
    return context;
  }

  function tone(type: OscillatorType, frequency: number, start: number, length: number, volume: number, output: AudioNode | null = master) {
    if (!context || !output) return;
    const oscillator = context.createOscillator();
    const gain = context.createGain();
    oscillator.type = type;
    oscillator.frequency.value = frequency;
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(volume, start + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + length);
    oscillator.connect(gain).connect(output);
    oscillator.start(start);
    oscillator.stop(start + length + 0.05);
  }

  /** A burst of filtered noise: the body of a drum hit or a cymbal. */
  function burst(start: number, length: number, volume: number, filter: BiquadFilterType, frequency: number) {
    if (!context || !master) return;
    noise ??= (() => {
      const buffer = context.createBuffer(1, context.sampleRate * 2, context.sampleRate);
      const data = buffer.getChannelData(0);
      for (let index = 0; index < data.length; index++) data[index] = Math.random() * 2 - 1;
      return buffer;
    })();
    const source = context.createBufferSource();
    const biquad = context.createBiquadFilter();
    const gain = context.createGain();
    source.buffer = noise;
    biquad.type = filter;
    biquad.frequency.value = frequency;
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(volume, start + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + length);
    source.connect(biquad).connect(gain).connect(master);
    source.start(start);
    source.stop(start + length + 0.05);
  }

  const cues = createCues({
    get context() {
      return context;
    },
    get master() {
      return master;
    },
    tone,
    burst,
  });

  function scheduleLobby() {
    if (!context || !master) return;
    while (nextStepTime < context.currentTime + 0.4) {
      const step = nextStep % STEPS_PER_BAR;
      const chord = CHORDS[Math.floor(nextStep / STEPS_PER_BAR) % CHORDS.length];
      if (step === 0) tone("sine", hz(chord.bass), nextStepTime, STEP_SECONDS * 4, LOBBY_VOLUME * 1.4);
      if (step === 4) tone("sine", hz(chord.bass + 7), nextStepTime, STEP_SECONDS * 3, LOBBY_VOLUME);
      tone("triangle", hz(chord.notes[ARPEGGIO_ORDER[step]]), nextStepTime, STEP_SECONDS * 1.6, LOBBY_VOLUME);
      nextStep++;
      nextStepTime += STEP_SECONDS;
    }
  }

  const stopLobbyTune = () => {
    if (lobbyTimer !== null) clearInterval(lobbyTimer);
    lobbyTimer = null;
  };

  return {
    async unlock() {
      const audio = ensureContext();
      if (!audio) return false;
      try {
        await audio.resume();
      } catch {
        return false;
      }
      return isRunning();
    },
    isRunning,
    play(cue) {
      if (!context || !isRunning()) return;
      cues[cue](context.currentTime + 0.02);
    },
    startLobbyTune() {
      if (!context || !isRunning() || lobbyTimer !== null) return;
      nextStep = 0;
      nextStepTime = context.currentTime + 0.1;
      scheduleLobby();
      lobbyTimer = setInterval(scheduleLobby, 100);
    },
    stopLobbyTune,
    dispose() {
      stopLobbyTune();
      void context?.close().catch(() => undefined);
      context = null;
      master = null;
      noise = null;
    },
  };
}
