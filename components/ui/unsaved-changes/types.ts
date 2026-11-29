export type AskToDiscard = () => Promise<boolean>

export type Registry = {
  setDirty: (id: string, isDirty: boolean) => void
  remove: (id: string) => void
  isDirty: () => boolean
}

export type AppGuard = Registry & {
  /** Resolves true straight away when nothing is unsaved; otherwise asks. */
  confirmDiscard: AskToDiscard
  /** confirmDiscard for leaving the page: once confirmed, the browser's own prompt stays quiet. */
  confirmLeave: AskToDiscard
  /** An open dialog asks inside itself, so its focus trap and Escape keep working. */
  pushConfirmHost: (ask: AskToDiscard) => () => void
}

export type DialogGuard = Registry & { registerHost: () => () => void; ask: AskToDiscard }
