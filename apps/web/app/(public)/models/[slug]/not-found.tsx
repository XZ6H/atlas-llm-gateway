import Link from "next/link"

export default function ModelNotFound() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-24 text-center sm:px-6">
      <p className="section-label">404</p>
      <h1 className="mt-3 font-display text-4xl text-[var(--color-ink)]">Model not found</h1>
      <p className="mt-4 text-[var(--color-ink-muted)]">
        No entry for this slug in the atlas — it may not be indexed yet.
      </p>
      <div className="mt-8 flex justify-center gap-3">
        <Link
          href="/models"
          className="rounded-[var(--radius-md)] bg-[var(--color-ink)] px-5 py-2.5 text-sm font-semibold text-[var(--color-paper)] hover:opacity-85 transition-opacity"
        >
          Browse models
        </Link>
        <Link
          href="/suggest"
          className="rounded-[var(--radius-md)] border border-[var(--color-rule-strong)] px-5 py-2.5 text-sm font-semibold text-[var(--color-ink)] hover:bg-[var(--color-paper-raised)] transition-colors"
        >
          Suggest it
        </Link>
      </div>
    </div>
  )
}
