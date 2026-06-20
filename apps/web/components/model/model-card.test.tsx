import { render, screen } from "@testing-library/react"
import { describe, expect, it } from "vitest"
import { ModelCard } from "./model-card"

describe("ModelCard", () => {
  const defaults = {
    slug: "claude-opus-4-8",
    name: "Claude Opus 4.8",
    lab: "Anthropic",
    status: "active" as const,
  }

  it("renders model name and lab", () => {
    render(<ModelCard {...defaults} />)
    expect(screen.getByText("Claude Opus 4.8")).toBeInTheDocument()
    expect(screen.getByText("Anthropic")).toBeInTheDocument()
  })

  it("renders the status badge", () => {
    render(<ModelCard {...defaults} status="deprecated" />)
    expect(screen.getByText("deprecated")).toBeInTheDocument()
  })

  it("links to the model profile page", () => {
    render(<ModelCard {...defaults} />)
    expect(screen.getByRole("link")).toHaveAttribute("href", "/models/claude-opus-4-8")
  })

  it("renders context window when provided", () => {
    render(<ModelCard {...defaults} contextWindow={200000} />)
    expect(screen.getByText(/200K/)).toBeInTheDocument()
  })

  it("renders pricing when provided", () => {
    render(<ModelCard {...defaults} inputPerMtok={15} outputPerMtok={75} />)
    expect(screen.getByText(/\$15/)).toBeInTheDocument()
    expect(screen.getByText(/\$75/)).toBeInTheDocument()
  })

  it("omits pricing row when not provided", () => {
    render(<ModelCard {...defaults} />)
    expect(screen.queryByText(/Mtok/)).not.toBeInTheDocument()
  })
})
