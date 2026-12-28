export type VenueCue = "pop" | "tick" | "timesUp" | "newQuestion" | "answer" | "reveal3" | "reveal2" | "reveal1";

export type VenueSoundEngine = {
  unlock: () => Promise<boolean>;
  isRunning: () => boolean;
  play: (cue: VenueCue) => void;
  startLobbyTune: () => void;
  stopLobbyTune: () => void;
  dispose: () => void;
};
