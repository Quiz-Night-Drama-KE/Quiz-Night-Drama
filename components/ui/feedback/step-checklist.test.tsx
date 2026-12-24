import { render, screen } from "@testing-library/react"
import { describe, expect, it } from "vitest"
import { currentStepIndex, StepChecklist, type ChecklistStep } from "./step-checklist"

const step = (key: string, status: ChecklistStep["status"], done = 0, total = 4): ChecklistStep => ({ key, label: `Label ${key}`, status, done, total })

describe("currentStepIndex", () => {
  it("prefers the running step, then the first unfinished, then the last", () => {
    expect(currentStepIndex([step("a", "done"), step("b", "running"), step("c", "waiting")])).toBe(1)
    expect(currentStepIndex([step("a", "done"), step("b", "waiting")])).toBe(1)
    expect(currentStepIndex([step("a", "done"), step("b", "done")])).toBe(1)
  })
})

describe("StepChecklist", () => {
  it("announces the current step as 'Step n of total' with its count", () => {
    render(<StepChecklist title="Reviewing" steps={[step("a", "done", 4), step("b", "running", 2), step("c", "waiting")]} />)
    const status = screen.getByRole("status")
    expect(status.textContent).toContain("Step 2 of 3")
    expect(status.textContent).toContain("Label b")
    expect(status.textContent).toContain("2 of 4")
  })

  it("says done when every step is", () => {
    render(<StepChecklist title="Reviewing" steps={[step("a", "done", 4), step("b", "done", 4)]} />)
    expect(screen.getByRole("status").textContent).toContain("Step 2 of 2: done")
  })

  it("keeps the full list for wider screens", () => {
    render(<StepChecklist title="Reviewing" steps={[step("a", "done", 4), step("b", "running", 1)]} />)
    expect(screen.getAllByRole("listitem")).toHaveLength(2)
  })
})
