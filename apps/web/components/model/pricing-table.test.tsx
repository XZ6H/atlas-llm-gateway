import { render, screen } from "@testing-library/react"
import { describe, expect, it } from "vitest"
import { PricingTable } from "./pricing-table"

const snapshots = [
  {
    id: "1",
    effectiveDate: "2026-01-15",
    inputPerMtok: "10.0000",
    outputPerMtok: "50.0000",
    cachedInputPerMtok: "1.0000",
    sourceUrl: "https://docs.anthropic.com/pricing",
  },
  {
    id: "2",
    effectiveDate: "2025-06-01",
    inputPerMtok: "15.0000",
    outputPerMtok: "75.0000",
    cachedInputPerMtok: null,
    sourceUrl: "https://docs.anthropic.com/pricing-old",
  },
]

describe("PricingTable", () => {
  it("renders the current (newest) snapshot marked as current", () => {
    render(<PricingTable snapshots={snapshots} />)
    expect(screen.getByText("current")).toBeInTheDocument()
    expect(screen.getByText("$10")).toBeInTheDocument()
    expect(screen.getByText("$50")).toBeInTheDocument()
  })

  it("renders historical rows", () => {
    render(<PricingTable snapshots={snapshots} />)
    expect(screen.getByText("$15")).toBeInTheDocument()
    expect(screen.getByText("Jun 1, 2025")).toBeInTheDocument()
  })

  it("renders cached price or em dash", () => {
    render(<PricingTable snapshots={snapshots} />)
    expect(screen.getByText("$1")).toBeInTheDocument()
    expect(screen.getByText("—")).toBeInTheDocument()
  })

  it("cites every row's source", () => {
    render(<PricingTable snapshots={snapshots} />)
    expect(screen.getAllByRole("link")).toHaveLength(2)
  })

  it("renders an empty state when no pricing exists", () => {
    render(<PricingTable snapshots={[]} />)
    expect(screen.getByText(/no published pricing/i)).toBeInTheDocument()
  })
})
