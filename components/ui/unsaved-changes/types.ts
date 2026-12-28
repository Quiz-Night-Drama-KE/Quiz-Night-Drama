export type AskToDiscard = () => Promise<boolean>

export type Registry = {
  setDirty: (id: string, isDirty: boolean) => void
  remove: (id: string) => void
  isDirty: () => boolean
}

export type AppGuard = Registry & {
  confirmDiscard: AskToDiscard
  confirmLeave: AskToDiscard
  pushConfirmHost: (ask: AskToDiscard) => () => void
}

export type DialogGuard = Registry & { registerHost: () => () => void; ask: AskToDiscard }
