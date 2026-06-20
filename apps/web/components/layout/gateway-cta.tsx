import Link from "next/link"

/** Conversion band reused across the wiki (SEO funnel) → signup. */
export function GatewayCta({ model }: { model?: string }) {
  return (
    <section className="section-rule">
      <div className="flex flex-col gap-4 rounded-[var(--radius-md)] border border-[var(--color-rule-strong)] bg-[var(--color-paper-raised)] px-6 py-6 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="font-display text-xl text-[var(--color-ink)]">
            {model ? `Track ${model} spend in your app` : "Track every dollar your LLMs spend"}
          </h2>
          <p className="mt-1 max-w-xl text-sm text-[var(--color-ink-muted)]">
            Drop in one log call — your requests still go straight to the provider, so Atlas can
            never break your app. Exact cost from the same cited pricing you see here, plus alerts.
            Open source &amp; self-hostable.
          </p>
        </div>
        <div className="flex shrink-0 items-center gap-3">
          <Link
            href="/signup"
            className="rounded-[var(--radius-md)] bg-[var(--color-ink)] px-5 py-2.5 text-sm font-semibold text-[var(--color-paper)] transition-opacity hover:opacity-85"
          >
            Start free
          </Link>
          <Link href="/pricing" className="text-sm text-[var(--color-accent)] hover:underline">
            Pricing →
          </Link>
        </div>
      </div>
    </section>
  )
}
