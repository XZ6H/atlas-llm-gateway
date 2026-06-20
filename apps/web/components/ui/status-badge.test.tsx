import { render, screen } from "@testing-library/react"
import { describe, expect, it } from "vitest"
import { StatusBadge } from "./status-badge"

describe("StatusBadge", () => {
  it.each(["active", "deprecated", "retired"] as const)("renders the %s label", (status) => {
    render(<StatusBadge status={status} />)
    expect(screen.getByText(status)).toBeInTheDocument()
  })

  it("marks the badge with the status for styling hooks", () => {
    render(<StatusBadge status="deprecated" />)
    expect(screen.getByTestId("status-badge")).toHaveAttribute("data-status", "deprecated")
  })
})
