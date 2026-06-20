import type { Metadata } from "next"

export const metadata: Metadata = {
  title: "Terms of Use",
  robots: { index: false, follow: false },
}

export default function TermsPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-16 sm:px-6">
      <h1 className="font-display text-4xl text-[var(--color-ink)]">Terms of Use</h1>
      <p className="mt-4 text-[var(--color-ink-muted)]">
        All data is compiled from cited public sources and provided as-is, without warranty. Model
        names and trademarks belong to their respective labs. Full terms to be published before
        launch.
      </p>
    </div>
  )
}
