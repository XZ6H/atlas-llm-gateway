import { render, screen } from "@testing-library/react"
import { describe, expect, it } from "vitest"
import { CiteLink } from "./cite-link"

describe("CiteLink", () => {
  it("renders a superscript source link with the href", () => {
    render(<CiteLink href="https://docs.anthropic.com/pricing" />)
    const link = screen.getByRole("link")
    expect(link).toHaveAttribute("href", "https://docs.anthropic.com/pricing")
    expect(link).toHaveTextContent("src")
  })

  it("opens in a new tab safely", () => {
    render(<CiteLink href="https://example.com" />)
    const link = screen.getByRole("link")
    expect(link).toHaveAttribute("target", "_blank")
    expect(link).toHaveAttribute("rel", expect.stringContaining("noopener"))
  })

  it("exposes the source domain in the accessible title", () => {
    render(<CiteLink href="https://www.anthropic.com/news/x" />)
    expect(screen.getByRole("link")).toHaveAttribute("title", "Source: www.anthropic.com")
  })

  it("renders a custom label when given", () => {
    render(<CiteLink href="https://example.com" label="docs" />)
    expect(screen.getByRole("link")).toHaveTextContent("docs")
  })

  it("renders nothing for a missing href", () => {
    const { container } = render(<CiteLink href={null} />)
    expect(container).toBeEmptyDOMElement()
  })
})
