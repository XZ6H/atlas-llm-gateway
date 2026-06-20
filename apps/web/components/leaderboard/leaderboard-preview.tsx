import { formatPrice } from "@/lib/utils/format"
import Link from "next/link"

type PreviewEntry = {
  rank: number
  slug: string
  name: string
  lab: string
  inputPerMtok: number
  outputPerMtok: number
}

export function LeaderboardPreview({ entries }: { entries: PreviewEntry[] }) {
  return (
    <section data-testid="leaderboard-preview" className="section-rule">
      <div className="mb-4 flex items-baseline justify-between">
        <h2 className="section-label">Price index — cheapest input first</h2>
        <Link
          href="/leaderboard"
          className="text-sm text-[var(--color-accent)] hover:underline underline-offset-4"
        >
          Full leaderboard →
        </Link>
      </div>

      <ol className="flex flex-col">
        {entries.map((e) => (
          <li key={e.slug}>
            <Link
              href={`/models/${e.slug}`}
              className="group flex items-baseline gap-4 border-b border-[var(--color-rule)] py-3 last:border-b-0"
            >
              <span className="w-5 font-mono text-xs text-[var(--color-ink-faint)]">{e.rank}</span>
              <span className="font-medium text-[var(--color-ink)] group-hover:text-[var(--color-accent)] transition-colors">
                {e.name}
              </span>
              <span className="hidden text-sm text-[var(--color-ink-muted)] sm:inline">
                {e.lab}
              </span>
              <span className="ml-auto font-mono text-sm text-[var(--color-ink)]">
                {formatPrice(e.inputPerMtok)} / {formatPrice(e.outputPerMtok)}
                <span className="ml-1 text-xs text-[var(--color-ink-faint)]">Mtok</span>
              </span>
            </Link>
          </li>
        ))}
      </ol>
    </section>
  )
}
