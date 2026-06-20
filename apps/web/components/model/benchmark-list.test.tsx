import { render, screen } from "@testing-library/react"
import { describe, expect, it } from "vitest"
import { BenchmarkList } from "./benchmark-list"

const scores = [
  {
    id: "1",
    benchmark: "SWE-bench Verified",
    score: "74.50",
    maxScore: "100.00",
    selfReported: true,
    sourceUrl: "https://www.anthropic.com/news/x",
  },
  {
    id: "2",
    benchmark: "GPQA Diamond",
    score: "81.20",
    maxScore: "100.00",
    selfReported: false,
    sourceUrl: "https://independent-evals.example/x",
  },
]

describe("BenchmarkList", () => {
  it("renders benchmark names and scores", () => {
    render(<BenchmarkList scores={scores} />)
    expect(screen.getByText("SWE-bench Verified")).toBeInTheDocument()
    expect(screen.getByText("74.5")).toBeInTheDocument()
    expect(screen.getByText("81.2")).toBeInTheDocument()
  })

  it("flags provenance: self-reported vs independent", () => {
    render(<BenchmarkList scores={scores} />)
    expect(screen.getByText("self-reported")).toBeInTheDocument()
    expect(screen.getByText("independent")).toBeInTheDocument()
  })

  it("renders score bars proportional to max", () => {
    render(<BenchmarkList scores={scores} />)
    const bars = screen.getAllByTestId("benchmark-bar")
    expect(bars[0]).toHaveStyle({ width: "74.5%" })
  })

  it("cites every score", () => {
    render(<BenchmarkList scores={scores} />)
    expect(screen.getAllByRole("link")).toHaveLength(2)
  })

  it("renders an empty state when no scores exist", () => {
    render(<BenchmarkList scores={[]} />)
    expect(screen.getByText(/no published benchmark/i)).toBeInTheDocument()
  })
})
