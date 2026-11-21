export type SetupState = {
  /** At least one active (not archived) venue. */
  hasVenue: boolean;
  /** At least one imported past quiz. */
  hasImport: boolean;
  /** More than one member, or an invitation still waiting. */
  hasTeam: boolean;
  /** At least one night of any status. */
  hasNight: boolean;
};

export type SetupProgress = { state: SetupState; isDismissed: boolean };

export const SETUP_STEP_COUNT = 4;

export const doneCount = (state: SetupState): number => Object.values(state).filter(Boolean).length;

export const isSetupComplete = (state: SetupState): boolean => doneCount(state) === SETUP_STEP_COUNT;

/** The checklist shows until every step is done or the host hides it. */
export const shouldShowChecklist = ({ state, isDismissed }: SetupProgress): boolean => !isDismissed && !isSetupComplete(state);
