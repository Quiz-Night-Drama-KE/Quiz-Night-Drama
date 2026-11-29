"use client"

import * as React from "react"
import type { AppGuard, DialogGuard } from "./types"

export const AppGuardContext = React.createContext<AppGuard | null>(null)
export const DialogGuardContext = React.createContext<DialogGuard | null>(null)
