import { render, screen } from "@testing-library/react"
import { describe, expect, it } from "vitest"
import { Notice } from "./notice"

describe("Notice", () => {
  it("uses a lighter background than the tone's chips, with a tinted border", () => {
    render(<Notice tone="warning" title="Needs a look">Pick the answer.</Notice>)
    const banner = screen.getByText("Needs a look").closest("[data-slot=notice]")
    expect(banner).toHaveClass("bg-warning-bg/50", "border-warning/30")
  })
})
