import { render, screen } from "@testing-library/react"
import { describe, expect, it } from "vitest"
import { SpecSheet } from "./spec-sheet"

const model = {
  apiModelId: "claude-opus-4-8",
  releaseDate: "2026-01-15",
  knowledgeCutoff: "Jan 2026",
  contextWindow: 200000,
  maxOutput: 64000,
  modalitiesIn: ["text", "image"],
  modalitiesOut: ["text"],
  license: "proprietary" as const,
  docsUrl: "https://docs.anthropic.com/en/docs/about-claude/models",
  announcementUrl: "https://www.anthropic.com/news/claude-opus-4-8",
}

describe("SpecSheet", () => {
  it("renders the API model id in mono", () => {
    render(<SpecSheet {...model} />)
    expect(screen.getByText("claude-opus-4-8")).toBeInTheDocument()
  })

  it("renders context window and max output formatted", () => {
    render(<SpecSheet {...model} />)
    expect(screen.getByText("200K")).toBeInTheDocument()
    expect(screen.getByText("64K")).toBeInTheDocument()
  })

  it("renders modalities as arrows", () => {
    render(<SpecSheet {...model} />)
    expect(screen.getByText("text, image → text")).toBeInTheDocument()
  })

  it("renders the release date and knowledge cutoff", () => {
    render(<SpecSheet {...model} />)
    expect(screen.getByText("Jan 15, 2026")).toBeInTheDocument()
    expect(screen.getByText("Jan 2026")).toBeInTheDocument()
  })

  it("cites the docs url for spec facts", () => {
    render(<SpecSheet {...model} />)
    const cites = screen.getAllByTitle(/Source: docs.anthropic.com/)
    expect(cites.length).toBeGreaterThan(0)
  })

  it("renders em dashes for missing values", () => {
    render(<SpecSheet {...model} contextWindow={null} apiModelId={null} />)
    expect(screen.getAllByText("—").length).toBeGreaterThan(0)
  })

  it("renders license label", () => {
    render(<SpecSheet {...model} license="open_weights" />)
    expect(screen.getByText("open weights")).toBeInTheDocument()
  })
})
