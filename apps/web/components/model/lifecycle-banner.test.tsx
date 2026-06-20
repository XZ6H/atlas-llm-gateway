import { render, screen } from "@testing-library/react"
import { describe, expect, it } from "vitest"
import { LifecycleBanner } from "./lifecycle-banner"

describe("LifecycleBanner", () => {
  it("renders nothing for an active model", () => {
    const { container } = render(
      <LifecycleBanner
        status="active"
        deprecationDate={null}
        retirementDate={null}
        migrationTargetSlug={null}
        migrationTargetName={null}
        sourceUrl={null}
      />,
    )
    expect(container).toBeEmptyDOMElement()
  })

  it("warns about deprecation with the retirement date", () => {
    render(
      <LifecycleBanner
        status="deprecated"
        deprecationDate="2026-03-01"
        retirementDate="2026-09-01"
        migrationTargetSlug="claude-opus-4-8"
        migrationTargetName="Claude Opus 4.8"
        sourceUrl="https://docs.anthropic.com/deprecations"
      />,
    )
    expect(screen.getByText("This model is deprecated.")).toBeInTheDocument()
    expect(screen.getByText(/Sep 1, 2026/)).toBeInTheDocument()
  })

  it("links to the migration target", () => {
    render(
      <LifecycleBanner
        status="deprecated"
        deprecationDate="2026-03-01"
        retirementDate={null}
        migrationTargetSlug="claude-opus-4-8"
        migrationTargetName="Claude Opus 4.8"
        sourceUrl={null}
      />,
    )
    const link = screen.getByRole("link", { name: /Claude Opus 4.8/ })
    expect(link).toHaveAttribute("href", "/models/claude-opus-4-8")
  })

  it("marks a retired model as shut down", () => {
    render(
      <LifecycleBanner
        status="retired"
        deprecationDate="2025-03-01"
        retirementDate="2025-09-01"
        migrationTargetSlug={null}
        migrationTargetName={null}
        sourceUrl={null}
      />,
    )
    expect(screen.getByText(/retired/i)).toBeInTheDocument()
  })
})
