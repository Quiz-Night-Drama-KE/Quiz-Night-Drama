/** The sounds the venue screen can make. */
export type VenueCue = "pop" | "tick" | "timesUp" | "newQuestion" | "answer" | "reveal3" | "reveal2" | "reveal1";

/** What the venue screen needs from its sound: the hook talks to this, tests swap in a fake. */
export type VenueSoundEngine = {
  /** Creates and resumes the AudioContext (needs a tap); true once sound can play. */
  unlock: () => Promise<boolean>;
  /** True while the AudioContext is running, so sound can actually play. */
  isRunning: () => boolean;
  play: (cue: VenueCue) => void;
  startLobbyTune: () => void;
  stopLobbyTune: () => void;
  /** Silences everything and releases the AudioContext. */
  dispose: () => void;
};
