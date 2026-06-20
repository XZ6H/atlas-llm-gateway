import Link from "next/link"

export function Footer() {
  return (
    <footer className="mt-24 border-t-2 border-[var(--color-rule-strong)] bg-[var(--color-paper)]">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6">
        <div className="grid grid-cols-2 gap-8 sm:grid-cols-4">
          <div>
            <p className="font-display text-lg text-[var(--color-ink)]">Model Atlas</p>
            <p className="mt-2 text-sm text-[var(--color-ink-muted)]">
              The cited wiki for AI models. No estimates, no vibes — every fact links to its source.
            </p>
          </div>

          <div>
            <p className="section-label">Explore</p>
            <ul className="mt-3 space-y-2">
              {(
                [
                  { href: "/models", label: "Browse models" },
                  { href: "/compare", label: "Compare" },
                  { href: "/leaderboard", label: "Leaderboard" },
                  { href: "/news", label: "News" },
                ] as const
              ).map((l) => (
                <li key={l.href}>
                  <Link
                    href={l.href}
                    className="text-sm text-[var(--color-ink-muted)] hover:text-[var(--color-ink)] transition-colors"
                  >
                    {l.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <p className="section-label">Legal</p>
            <ul className="mt-3 space-y-2">
              {(
                [
                  { href: "/privacy", label: "Privacy policy" },
                  { href: "/terms", label: "Terms of use" },
                ] as const
              ).map((l) => (
                <li key={l.href}>
                  <Link
                    href={l.href}
                    className="text-sm text-[var(--color-ink-muted)] hover:text-[var(--color-ink)] transition-colors"
                  >
                    {l.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <p className="section-label">Community</p>
            <ul className="mt-3 space-y-2">
              <li>
                <Link
                  href="/suggest"
                  className="text-sm text-[var(--color-ink-muted)] hover:text-[var(--color-ink)] transition-colors"
                >
                  Suggest a model
                </Link>
              </li>
              <li>
                <Link
                  href="/suggest"
                  className="text-sm text-[var(--color-ink-muted)] hover:text-[var(--color-ink)] transition-colors"
                >
                  Report an inaccuracy
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-12 flex flex-col gap-2 border-t border-[var(--color-rule)] pt-6 sm:flex-row sm:items-center sm:justify-between">
          <p className="font-mono text-xs text-[var(--color-ink-faint)]">
            © {new Date().getFullYear()} Model Atlas. Every published figure cites its source.
          </p>
          <p className="font-mono text-xs text-[var(--color-ink-faint)]">
            Not affiliated with any AI lab.
          </p>
        </div>
      </div>
    </footer>
  )
}
