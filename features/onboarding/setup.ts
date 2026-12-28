export type SetupState = {
  hasVenue: boolean;
  hasImport: boolean;
  hasTeam: boolean;
  hasNight: boolean;
};

export type SetupProgress = { state: SetupState; isDismissed: boolean };

export const SETUP_STEP_COUNT = 4;

export const doneCount = (state: SetupState): number => Object.values(state).filter(Boolean).length;

export const isSetupComplete = (state: SetupState): boolean => doneCount(state) === SETUP_STEP_COUNT;
