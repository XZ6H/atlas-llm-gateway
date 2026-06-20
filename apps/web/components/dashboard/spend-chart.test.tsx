import { render, screen } from "@testing-library/react"
import { describe, expect, it, vi } from "vitest"
import { SpendChart } from "./spend-chart"

// Recharts' ResponsiveContainer needs a sized parent in jsdom; stub it to a plain div.
vi.mock("recharts", async (orig) => {
  const actual = await orig<typeof import("recharts")>()
  return {
    ...actual,
    ResponsiveContainer: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
  }
})

describe("SpendChart", () => {
  it("shows an empty-state message with no data", () => {
    render(<SpendChart data={[]} />)
    expect(screen.getByText(/no usage yet/i)).toBeInTheDocument()
    expect(screen.queryByTestId("spend-chart")).not.toBeInTheDocument()
  })

  it("renders the chart container when there is data", () => {
    render(
      <SpendChart
        data={[
          { day: "2026-06-01", costUsd: 0.12 },
          { day: "2026-06-02", costUsd: 0.34 },
        ]}
      />,
    )
    expect(screen.getByTestId("spend-chart")).toBeInTheDocument()
  })
})
